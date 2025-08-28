from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func, extract, and_
from datetime import datetime, timedelta

from src.models.user import User, ServiceRequest, RequestUpdate, db

analytics_bp = Blueprint('analytics', __name__)

@analytics_bp.route('/analytics/dashboard', methods=['GET'])
@jwt_required()
def get_dashboard_analytics():
    """الحصول على إحصائيات لوحة التحكم (للموظفين فقط)"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user or user.role != 'staff':
            return jsonify({'error': 'يجب أن تكون موظفاً للوصول لهذه البيانات'}), 403
        
        # إجمالي عدد الطلبات
        total_requests = ServiceRequest.query.count()
        
        # عدد الطلبات حسب الحالة
        status_counts = db.session.query(
            ServiceRequest.status,
            func.count(ServiceRequest.id).label('count')
        ).group_by(ServiceRequest.status).all()
        
        status_stats = {}
        for status, count in status_counts:
            status_stats[status] = count
        
        # عدد الطلبات حسب النوع
        type_counts = db.session.query(
            ServiceRequest.request_type,
            func.count(ServiceRequest.id).label('count')
        ).group_by(ServiceRequest.request_type).all()
        
        type_stats = {}
        for req_type, count in type_counts:
            type_stats[req_type] = count
        
        # الطلبات الجديدة (آخر 7 أيام)
        week_ago = datetime.utcnow() - timedelta(days=7)
        new_requests = ServiceRequest.query.filter(
            ServiceRequest.submitted_at >= week_ago
        ).count()
        
        # الطلبات المكتملة (آخر 7 أيام)
        completed_requests = ServiceRequest.query.filter(
            and_(
                ServiceRequest.status == 'Completed',
                ServiceRequest.completed_at >= week_ago
            )
        ).count()
        
        # متوسط وقت الاستجابة (بالأيام)
        completed_with_times = db.session.query(
            ServiceRequest.submitted_at,
            ServiceRequest.completed_at
        ).filter(
            and_(
                ServiceRequest.status == 'Completed',
                ServiceRequest.completed_at.isnot(None)
            )
        ).all()
        
        avg_response_time = 0
        if completed_with_times:
            total_time = sum([
                (req.completed_at - req.submitted_at).total_seconds() 
                for req in completed_with_times
            ])
            avg_response_time = total_time / len(completed_with_times) / 86400  # تحويل إلى أيام
        
        # الطلبات حسب الشهر (آخر 6 أشهر)
        monthly_stats = []
        for i in range(6):
            month_start = datetime.utcnow().replace(day=1) - timedelta(days=30*i)
            month_end = month_start + timedelta(days=31)
            
            month_requests = ServiceRequest.query.filter(
                and_(
                    ServiceRequest.submitted_at >= month_start,
                    ServiceRequest.submitted_at < month_end
                )
            ).count()
            
            monthly_stats.append({
                'month': month_start.strftime('%Y-%m'),
                'count': month_requests
            })
        
        monthly_stats.reverse()  # ترتيب من الأقدم إلى الأحدث
        
        return jsonify({
            'total_requests': total_requests,
            'status_stats': status_stats,
            'type_stats': type_stats,
            'new_requests_week': new_requests,
            'completed_requests_week': completed_requests,
            'avg_response_time_days': round(avg_response_time, 2),
            'monthly_stats': monthly_stats
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'حدث خطأ أثناء جلب الإحصائيات'}), 500

@analytics_bp.route('/analytics/requests-by-location', methods=['GET'])
@jwt_required()
def get_requests_by_location():
    """الحصول على الطلبات مع مواقعها للعرض على الخريطة (للموظفين فقط)"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user or user.role != 'staff':
            return jsonify({'error': 'يجب أن تكون موظفاً للوصول لهذه البيانات'}), 403
        
        # معاملات التصفية
        status = request.args.get('status')
        request_type = request.args.get('request_type')
        
        # بناء الاستعلام
        query = ServiceRequest.query
        
        if status:
            query = query.filter(ServiceRequest.status == status)
        
        if request_type:
            query = query.filter(ServiceRequest.request_type == request_type)
        
        requests_list = query.all()
        
        # تحويل النتائج مع إضافة معلومات الموقع
        results = []
        for req in requests_list:
            req_dict = req.to_dict()
            
            # إضافة إحداثيات الموقع
            if req.location:
                from geoalchemy2.functions import ST_X, ST_Y
                location_query = db.session.query(
                    ST_X(req.location).label('longitude'),
                    ST_Y(req.location).label('latitude')
                ).filter(ServiceRequest.id == req.id).first()
                
                if location_query:
                    req_dict['location'] = {
                        'latitude': float(location_query.latitude),
                        'longitude': float(location_query.longitude)
                    }
            
            # إضافة معلومات أساسية
            if req.citizen:
                req_dict['citizen_name'] = req.citizen.full_name
            
            results.append(req_dict)
        
        return jsonify({'requests': results}), 200
        
    except Exception as e:
        return jsonify({'error': 'حدث خطأ أثناء جلب بيانات المواقع'}), 500

@analytics_bp.route('/analytics/performance', methods=['GET'])
@jwt_required()
def get_performance_analytics():
    """الحصول على إحصائيات الأداء (للموظفين فقط)"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user or user.role != 'staff':
            return jsonify({'error': 'يجب أن تكون موظفاً للوصول لهذه البيانات'}), 403
        
        # معدل الإنجاز (نسبة الطلبات المكتملة)
        total_requests = ServiceRequest.query.count()
        completed_requests = ServiceRequest.query.filter(
            ServiceRequest.status == 'Completed'
        ).count()
        
        completion_rate = (completed_requests / total_requests * 100) if total_requests > 0 else 0
        
        # متوسط وقت الاستجابة لكل نوع طلب
        response_times_by_type = {}
        request_types = db.session.query(ServiceRequest.request_type).distinct().all()
        
        for (req_type,) in request_types:
            completed_of_type = db.session.query(
                ServiceRequest.submitted_at,
                ServiceRequest.completed_at
            ).filter(
                and_(
                    ServiceRequest.request_type == req_type,
                    ServiceRequest.status == 'Completed',
                    ServiceRequest.completed_at.isnot(None)
                )
            ).all()
            
            if completed_of_type:
                total_time = sum([
                    (req.completed_at - req.submitted_at).total_seconds() 
                    for req in completed_of_type
                ])
                avg_time = total_time / len(completed_of_type) / 86400  # أيام
                response_times_by_type[req_type] = round(avg_time, 2)
            else:
                response_times_by_type[req_type] = 0
        
        # أداء الموظفين (عدد الطلبات المكتملة لكل موظف)
        staff_performance = db.session.query(
            ServiceRequest.assigned_to,
            func.count(ServiceRequest.id).label('completed_count')
        ).filter(
            ServiceRequest.status == 'Completed'
        ).group_by(ServiceRequest.assigned_to).all()
        
        staff_stats = []
        for staff_id, count in staff_performance:
            if staff_id:
                from src.models.user import Staff
                staff = Staff.query.get(staff_id)
                if staff:
                    staff_stats.append({
                        'staff_name': staff.full_name,
                        'completed_requests': count
                    })
        
        # اتجاهات الطلبات (آخر 30 يوم)
        daily_stats = []
        for i in range(30):
            day = datetime.utcnow().date() - timedelta(days=i)
            day_start = datetime.combine(day, datetime.min.time())
            day_end = datetime.combine(day, datetime.max.time())
            
            day_requests = ServiceRequest.query.filter(
                and_(
                    ServiceRequest.submitted_at >= day_start,
                    ServiceRequest.submitted_at <= day_end
                )
            ).count()
            
            day_completed = ServiceRequest.query.filter(
                and_(
                    ServiceRequest.completed_at >= day_start,
                    ServiceRequest.completed_at <= day_end
                )
            ).count()
            
            daily_stats.append({
                'date': day.isoformat(),
                'submitted': day_requests,
                'completed': day_completed
            })
        
        daily_stats.reverse()  # ترتيب من الأقدم إلى الأحدث
        
        return jsonify({
            'completion_rate': round(completion_rate, 2),
            'response_times_by_type': response_times_by_type,
            'staff_performance': staff_stats,
            'daily_trends': daily_stats
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'حدث خطأ أثناء جلب إحصائيات الأداء'}), 500

@analytics_bp.route('/analytics/export', methods=['GET'])
@jwt_required()
def export_analytics():
    """تصدير التقارير (للموظفين فقط)"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user or user.role != 'staff':
            return jsonify({'error': 'يجب أن تكون موظفاً للوصول لهذه البيانات'}), 403
        
        # معاملات التصفية
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        status = request.args.get('status')
        request_type = request.args.get('request_type')
        
        # بناء الاستعلام
        query = ServiceRequest.query
        
        if start_date:
            try:
                start_dt = datetime.fromisoformat(start_date)
                query = query.filter(ServiceRequest.submitted_at >= start_dt)
            except ValueError:
                return jsonify({'error': 'تاريخ البداية غير صحيح'}), 400
        
        if end_date:
            try:
                end_dt = datetime.fromisoformat(end_date)
                query = query.filter(ServiceRequest.submitted_at <= end_dt)
            except ValueError:
                return jsonify({'error': 'تاريخ النهاية غير صحيح'}), 400
        
        if status:
            query = query.filter(ServiceRequest.status == status)
        
        if request_type:
            query = query.filter(ServiceRequest.request_type == request_type)
        
        requests_list = query.order_by(ServiceRequest.submitted_at.desc()).all()
        
        # تحويل النتائج
        results = []
        for req in requests_list:
            req_dict = req.to_dict()
            
            # إضافة معلومات إضافية
            if req.citizen:
                req_dict['citizen_name'] = req.citizen.full_name
                req_dict['citizen_phone'] = req.citizen.phone_number
            
            if req.assigned_staff:
                req_dict['assigned_staff_name'] = req.assigned_staff.full_name
                req_dict['staff_department'] = req.assigned_staff.department
            
            # حساب مدة المعالجة
            if req.completed_at and req.submitted_at:
                processing_time = (req.completed_at - req.submitted_at).total_seconds() / 86400
                req_dict['processing_time_days'] = round(processing_time, 2)
            
            results.append(req_dict)
        
        return jsonify({
            'export_data': results,
            'total_records': len(results),
            'export_date': datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'حدث خطأ أثناء تصدير البيانات'}), 500

