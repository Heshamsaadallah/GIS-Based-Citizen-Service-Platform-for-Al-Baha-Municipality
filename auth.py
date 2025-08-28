from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from src.models.user import User, Citizen, Staff, db

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register/citizen', methods=['POST'])
def register_citizen():
    """تسجيل مواطن جديد"""
    try:
        data = request.json
        
        # التحقق من وجود البيانات المطلوبة
        required_fields = ['username', 'password', 'email', 'full_name']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'حقل {field} مطلوب'}), 400
        
        # التحقق من عدم وجود مستخدم بنفس اسم المستخدم أو البريد الإلكتروني
        if User.query.filter_by(username=data['username']).first():
            return jsonify({'error': 'اسم المستخدم موجود بالفعل'}), 400
        
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'error': 'البريد الإلكتروني موجود بالفعل'}), 400
        
        # إنشاء مستخدم جديد
        user = User(
            username=data['username'],
            email=data['email'],
            role='citizen'
        )
        user.set_password(data['password'])
        
        db.session.add(user)
        db.session.flush()  # للحصول على user.id
        
        # إنشاء ملف المواطن
        citizen = Citizen(
            user_id=user.id,
            full_name=data['full_name'],
            phone_number=data.get('phone_number')
        )
        
        db.session.add(citizen)
        db.session.commit()
        
        # إنشاء token
        access_token = create_access_token(identity=user.id)
        
        return jsonify({
            'message': 'تم تسجيل المواطن بنجاح',
            'access_token': access_token,
            'user': user.to_dict(),
            'citizen': citizen.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'حدث خطأ أثناء التسجيل'}), 500

@auth_bp.route('/register/staff', methods=['POST'])
def register_staff():
    """تسجيل موظف جديد"""
    try:
        data = request.json
        
        # التحقق من وجود البيانات المطلوبة
        required_fields = ['username', 'password', 'email', 'full_name']
        for field in required_fields:
            if field not in data:
                return jsonify({'error': f'حقل {field} مطلوب'}), 400
        
        # التحقق من عدم وجود مستخدم بنفس اسم المستخدم أو البريد الإلكتروني
        if User.query.filter_by(username=data['username']).first():
            return jsonify({'error': 'اسم المستخدم موجود بالفعل'}), 400
        
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'error': 'البريد الإلكتروني موجود بالفعل'}), 400
        
        # إنشاء مستخدم جديد
        user = User(
            username=data['username'],
            email=data['email'],
            role='staff'
        )
        user.set_password(data['password'])
        
        db.session.add(user)
        db.session.flush()  # للحصول على user.id
        
        # إنشاء ملف الموظف
        staff = Staff(
            user_id=user.id,
            full_name=data['full_name'],
            department=data.get('department')
        )
        
        db.session.add(staff)
        db.session.commit()
        
        # إنشاء token
        access_token = create_access_token(identity=user.id)
        
        return jsonify({
            'message': 'تم تسجيل الموظف بنجاح',
            'access_token': access_token,
            'user': user.to_dict(),
            'staff': staff.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'حدث خطأ أثناء التسجيل'}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    """تسجيل الدخول"""
    try:
        data = request.json
        
        if 'username' not in data or 'password' not in data:
            return jsonify({'error': 'اسم المستخدم وكلمة المرور مطلوبان'}), 400
        
        user = User.query.filter_by(username=data['username']).first()
        
        if user and user.check_password(data['password']):
            access_token = create_access_token(identity=user.id)
            
            # الحصول على بيانات إضافية حسب نوع المستخدم
            additional_data = {}
            if user.role == 'citizen' and user.citizen:
                additional_data['citizen'] = user.citizen.to_dict()
            elif user.role == 'staff' and user.staff:
                additional_data['staff'] = user.staff.to_dict()
            
            return jsonify({
                'message': 'تم تسجيل الدخول بنجاح',
                'access_token': access_token,
                'user': user.to_dict(),
                **additional_data
            }), 200
        else:
            return jsonify({'error': 'اسم المستخدم أو كلمة المرور غير صحيحة'}), 401
            
    except Exception as e:
        return jsonify({'error': 'حدث خطأ أثناء تسجيل الدخول'}), 500

@auth_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    """الحصول على ملف المستخدم الشخصي"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'المستخدم غير موجود'}), 404
        
        # الحصول على بيانات إضافية حسب نوع المستخدم
        additional_data = {}
        if user.role == 'citizen' and user.citizen:
            additional_data['citizen'] = user.citizen.to_dict()
        elif user.role == 'staff' and user.staff:
            additional_data['staff'] = user.staff.to_dict()
        
        return jsonify({
            'user': user.to_dict(),
            **additional_data
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'حدث خطأ أثناء جلب الملف الشخصي'}), 500

@auth_bp.route('/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    """تحديث ملف المستخدم الشخصي"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'المستخدم غير موجود'}), 404
        
        data = request.json
        
        # تحديث بيانات المستخدم الأساسية
        if 'email' in data:
            # التحقق من عدم وجود بريد إلكتروني مكرر
            existing_user = User.query.filter_by(email=data['email']).first()
            if existing_user and existing_user.id != user.id:
                return jsonify({'error': 'البريد الإلكتروني موجود بالفعل'}), 400
            user.email = data['email']
        
        # تحديث بيانات إضافية حسب نوع المستخدم
        if user.role == 'citizen' and user.citizen:
            if 'full_name' in data:
                user.citizen.full_name = data['full_name']
            if 'phone_number' in data:
                user.citizen.phone_number = data['phone_number']
        elif user.role == 'staff' and user.staff:
            if 'full_name' in data:
                user.staff.full_name = data['full_name']
            if 'department' in data:
                user.staff.department = data['department']
        
        db.session.commit()
        
        # الحصول على البيانات المحدثة
        additional_data = {}
        if user.role == 'citizen' and user.citizen:
            additional_data['citizen'] = user.citizen.to_dict()
        elif user.role == 'staff' and user.staff:
            additional_data['staff'] = user.staff.to_dict()
        
        return jsonify({
            'message': 'تم تحديث الملف الشخصي بنجاح',
            'user': user.to_dict(),
            **additional_data
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': 'حدث خطأ أثناء تحديث الملف الشخصي'}), 500

