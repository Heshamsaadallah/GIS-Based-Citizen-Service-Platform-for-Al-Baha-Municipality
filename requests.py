from flask import Blueprint, jsonify, request, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from werkzeug.utils import secure_filename
from geoalchemy2.functions import ST_X, ST_Y, ST_GeomFromText
from sqlalchemy import func, and_, or_
import os
import uuid
from datetime import datetime

from src.models.user import User, Citizen, Staff, ServiceRequest, RequestUpdate, RequestAttachment, db

requests_bp = Blueprint('requests', __name__)

# أنواع الطلبات المتاحة
REQUEST_TYPES = [
    'صيانة الطرق',
    'إنارة الشوارع', 
    'مشاكل البنية التحتية',
    'النظافة العامة',
    'الحدائق والمتنزهات',
    'أخرى'
]

# حالات الطلبات
REQUEST_STATUSES = [
    'Submitted',      # تم التقديم
    'Under Review',   # قيد المراجعة
    'In Progress',    # قيد التنفيذ
    'Completed'       # مكتمل
]

def allowed_file(filename):
    """التحقق من أن نوع الملف مسموح"""
    ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'pdf', 'doc', 'docx'}
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@requests_bp.route('/request-types', methods=['GET'])
def get_request_types():
    """الحصول على أنواع الطلبات المتاحة"""
    return jsonify({'request_types': REQUEST_TYPES}), 200

@requests_bp.route('/request-statuses', methods=['GET'])
def get_request_statuses():
    """الحصول على حالات الطلبات المتاحة"""
    status_translations = {
        'Submitted': 'تم التقديم',
        'Under Review': 'قيد المراجعة', 
        'In Progress': 'قيد التنفيذ',
        'Completed': 'مكتمل'
    }
    return jsonify({'request_statuses': status_translations}), 200

@requests_bp.route('/requests', methods=['POST'])
@jwt_required()
def create_request():
    """إنشاء طلب خدمة جديد"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user or user.role != 'citizen':
            return jsonify({'error': 'يجب أن تكون مواطناً لتقديم طلب'}), 403
        
        if not user.citizen:
            return jsonify({'error': 'ملف المواطن غير موجود'}), 404
        
        data = request.form.to_dict()
        
        # التحقق من البيانات المطلوبة
        required_fields = ['request_type', 'description', 'latitude', 'longitude']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'حقل {field} مطلوب'}), 400
        
        # التحقق من نوع الطلب
        if data['request_type'] not in REQUEST_TYPES:
            return jsonify({'error': 'نوع الطلب غير صحيح'}), 400
        
        # التحقق من الإحداثيات
        try:
            latitude = float(data['latitude'])
            longitude = float(data['longitude'])
            if not (-90 <= latitude <= 90) or not (-180 <= longitude <= 180):
                raise ValueError()
        except ValueError:
            return jsonify({'error': 'الإحداثيات غير صحيحة'}), 400
        
        # إنشاء الطلب
        service_request = ServiceRequest(
            citizen_id=user.citizen.id,
            request_type=data['request_type'],
            description=data['description'],
            location=f'POINT({longitude} {latitude})',
            status='Submitted'
        )
        
        db.session.add(service_request)
        db.session.flush()  # للحصول على request.id
        
        # معالجة الملفات المرفقة
        uploaded_files = []
        if 'attachments' in request.files:
            files = request.files.getlist('attachments')
            for file in files:
                if file and file.filename and allowed_file(file.filename):
                    # إنشاء اسم ملف آمن وفريد
                    filename = secure_filename(file.filename)
                    unique_filename = f"{uuid.uuid4()}_{filename}"
                    file_path = os.path.join(current_app.config['UPLOAD_FOLDER'], unique_filename)
                    
                    # حفظ الملف
                    file.save(file_path)
                    
                    # إضافة المرفق إلى قاعدة البيانات
                    attachment = RequestAttachment(
                        request_id=service_request.id,
                        file_path=file_path,
                        file_type=file.content_type
                    )
                    db.session.add(attachment)
                    uploaded_files.append(attachment.to_dict())
        
        db.session.commit()
        
        return jsonify({
            'message': 'تم إنشاء الطلب بنجاح',
            'request': service_request.to_dict(),
            'attachments': uploaded_files
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'حدث خطأ أثناء إنشاء الطلب'}), 500

@requests_bp.route('/requests', methods=['GET'])
@jwt_required()
def get_requests():
    """الحصول على قائمة الطلبات"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'المستخدم غير موجود'}), 404
        
        # معاملات البحث والتصفية
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        status = request.args.get('status')
        request_type = request.args.get('request_type')
        
        # بناء الاستعلام
        query = ServiceRequest.query
        
        # تصفية حسب المستخدم
        if user.role == 'citizen':
            if not user.citizen:
                return jsonify({'error': 'ملف المواطن غير موجود'}), 404
            query = query.filter(ServiceRequest.citizen_id == user.citizen.id)
        # الموظفون يمكنهم رؤية جميع الطلبات
        
        # تصفية حسب الحالة
        if status and status in [s for s in REQUEST_STATUSES]:
            query = query.filter(ServiceRequest.status == status)
        
        # تصفية حسب نوع الطلب
        if request_type and request_type in REQUEST_TYPES:
            query = query.filter(ServiceRequest.request_type == request_type)
        
        # ترتيب حسب تاريخ التقديم (الأحدث أولاً)
        query = query.order_by(ServiceRequest.submitted_at.desc())
        
        # تطبيق التصفح
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        requests_list = pagination.items
        
        # تحويل النتائج إلى قاموس مع إضافة معلومات الموقع
        results = []
        for req in requests_list:
            req_dict = req.to_dict()
            
            # إضافة إحداثيات الموقع
            if req.location:
                location_query = db.session.query(
                    ST_X(req.location).label('longitude'),
                    ST_Y(req.location).label('latitude')
                ).filter(ServiceRequest.id == req.id).first()
                
                if location_query:
                    req_dict['location'] = {
                        'latitude': float(location_query.latitude),
                        'longitude': float(location_query.longitude)
                    }
            
            # إضافة معلومات المواطن
            if req.citizen:
                req_dict['citizen_name'] = req.citizen.full_name
            
            # إضافة معلومات الموظف المعين
            if req.assigned_staff:
                req_dict['assigned_staff_name'] = req.assigned_staff.full_name
            
            results.append(req_dict)
        
        return jsonify({
            'requests': results,
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total': pagination.total,
                'pages': pagination.pages,
                'has_next': pagination.has_next,
                'has_prev': pagination.has_prev
            }
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'حدث خطأ أثناء جلب الطلبات'}), 500

@requests_bp.route('/requests/<int:request_id>', methods=['GET'])
@jwt_required()
def get_request(request_id):
    """الحصول على تفاصيل طلب محدد"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'المستخدم غير موجود'}), 404
        
        service_request = ServiceRequest.query.get(request_id)
        if not service_request:
            return jsonify({'error': 'الطلب غير موجود'}), 404
        
        # التحقق من الصلاحيات
        if user.role == 'citizen':
            if not user.citizen or service_request.citizen_id != user.citizen.id:
                return jsonify({'error': 'غير مسموح لك بعرض هذا الطلب'}), 403
        
        # تحويل الطلب إلى قاموس
        req_dict = service_request.to_dict()
        
        # إضافة إحداثيات الموقع
        if service_request.location:
            location_query = db.session.query(
                ST_X(service_request.location).label('longitude'),
                ST_Y(service_request.location).label('latitude')
            ).filter(ServiceRequest.id == request_id).first()
            
            if location_query:
                req_dict['location'] = {
                    'latitude': float(location_query.latitude),
                    'longitude': float(location_query.longitude)
                }
        
        # إضافة معلومات المواطن
        if service_request.citizen:
            req_dict['citizen'] = service_request.citizen.to_dict()
        
        # إضافة معلومات الموظف المعين
        if service_request.assigned_staff:
            req_dict['assigned_staff'] = service_request.assigned_staff.to_dict()
        
        # إضافة المرفقات
        req_dict['attachments'] = [att.to_dict() for att in service_request.attachments]
        
        # إضافة تاريخ التحديثات
        req_dict['updates'] = [update.to_dict() for update in service_request.updates]
        
        return jsonify({'request': req_dict}), 200
        
    except Exception as e:
        return jsonify({'error': 'حدث خطأ أثناء جلب تفاصيل الطلب'}), 500

@requests_bp.route('/requests/<int:request_id>/status', methods=['PUT'])
@jwt_required()
def update_request_status():
    """تحديث حالة الطلب (للموظفين فقط)"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user or user.role != 'staff':
            return jsonify({'error': 'يجب أن تكون موظفاً لتحديث حالة الطلب'}), 403
        
        request_id = request.view_args['request_id']
        service_request = ServiceRequest.query.get(request_id)
        if not service_request:
            return jsonify({'error': 'الطلب غير موجود'}), 404
        
        data = request.json
        new_status = data.get('status')
        notes = data.get('notes', '')
        
        if new_status not in REQUEST_STATUSES:
            return jsonify({'error': 'حالة الطلب غير صحيحة'}), 400
        
        # حفظ الحالة القديمة
        old_status = service_request.status
        
        # تحديث الطلب
        service_request.status = new_status
        if new_status == 'Completed':
            service_request.completed_at = datetime.utcnow()
        
        # إضافة تحديث إلى سجل التحديثات
        update_record = RequestUpdate(
            request_id=request_id,
            updated_by=user_id,
            old_status=old_status,
            new_status=new_status,
            notes=notes
        )
        
        db.session.add(update_record)
        db.session.commit()
        
        return jsonify({
            'message': 'تم تحديث حالة الطلب بنجاح',
            'request': service_request.to_dict(),
            'update': update_record.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'حدث خطأ أثناء تحديث حالة الطلب'}), 500

@requests_bp.route('/requests/<int:request_id>/assign', methods=['PUT'])
@jwt_required()
def assign_request():
    """تعيين طلب لموظف (للموظفين فقط)"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user or user.role != 'staff':
            return jsonify({'error': 'يجب أن تكون موظفاً لتعيين الطلبات'}), 403
        
        request_id = request.view_args['request_id']
        service_request = ServiceRequest.query.get(request_id)
        if not service_request:
            return jsonify({'error': 'الطلب غير موجود'}), 404
        
        data = request.json
        staff_id = data.get('staff_id')
        
        if staff_id:
            # التحقق من وجود الموظف
            staff = Staff.query.get(staff_id)
            if not staff:
                return jsonify({'error': 'الموظف غير موجود'}), 404
        
        # تحديث تعيين الطلب
        old_assigned_to = service_request.assigned_to
        service_request.assigned_to = staff_id
        
        # إضافة تحديث إلى سجل التحديثات
        notes = f"تم تعيين الطلب للموظف: {staff.full_name}" if staff_id else "تم إلغاء تعيين الطلب"
        update_record = RequestUpdate(
            request_id=request_id,
            updated_by=user_id,
            old_status=service_request.status,
            new_status=service_request.status,
            notes=notes
        )
        
        db.session.add(update_record)
        db.session.commit()
        
        return jsonify({
            'message': 'تم تعيين الطلب بنجاح',
            'request': service_request.to_dict(),
            'update': update_record.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'حدث خطأ أثناء تعيين الطلب'}), 500

@requests_bp.route('/staff', methods=['GET'])
@jwt_required()
def get_staff_list():
    """الحصول على قائمة الموظفين (للموظفين فقط)"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user or user.role != 'staff':
            return jsonify({'error': 'يجب أن تكون موظفاً للوصول لهذه البيانات'}), 403
        
        staff_list = Staff.query.all()
        
        return jsonify({
            'staff': [staff.to_dict() for staff in staff_list]
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'حدث خطأ أثناء جلب قائمة الموظفين'}), 500

