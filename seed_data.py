#!/usr/bin/env python3
"""
ملف لإضافة بيانات تجريبية لاختبار النظام
"""

import os
import sys
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from src.models.user import User, Citizen, Staff, ServiceRequest, db
from src.main import app

def create_sample_data():
    """إنشاء بيانات تجريبية"""
    
    with app.app_context():
        # حذف البيانات الموجودة (للاختبار فقط)
        db.drop_all()
        db.create_all()
        
        print("إنشاء المستخدمين التجريبيين...")
        
        # إنشاء مواطنين تجريبيين
        citizen_user1 = User(
            username='ahmed_citizen',
            email='ahmed@example.com',
            role='citizen'
        )
        citizen_user1.set_password('password123')
        
        citizen_user2 = User(
            username='fatima_citizen',
            email='fatima@example.com',
            role='citizen'
        )
        citizen_user2.set_password('password123')
        
        # إنشاء موظفين تجريبيين
        staff_user1 = User(
            username='mohammed_staff',
            email='mohammed@albaha.gov.sa',
            role='staff'
        )
        staff_user1.set_password('staff123')
        
        staff_user2 = User(
            username='sara_staff',
            email='sara@albaha.gov.sa',
            role='staff'
        )
        staff_user2.set_password('staff123')
        
        db.session.add_all([citizen_user1, citizen_user2, staff_user1, staff_user2])
        db.session.flush()
        
        # إنشاء ملفات المواطنين
        citizen1 = Citizen(
            user_id=citizen_user1.id,
            full_name='أحمد محمد العلي',
            phone_number='0501234567'
        )
        
        citizen2 = Citizen(
            user_id=citizen_user2.id,
            full_name='فاطمة عبدالله السعد',
            phone_number='0507654321'
        )
        
        # إنشاء ملفات الموظفين
        staff1 = Staff(
            user_id=staff_user1.id,
            full_name='محمد سعد الغامدي',
            department='الطرق والنقل'
        )
        
        staff2 = Staff(
            user_id=staff_user2.id,
            full_name='سارة أحمد الزهراني',
            department='الخدمات البلدية'
        )
        
        db.session.add_all([citizen1, citizen2, staff1, staff2])
        db.session.flush()
        
        print("إنشاء طلبات الخدمة التجريبية...")
        
        # إنشاء طلبات خدمة تجريبية
        # إحداثيات مدينة الباحة التقريبية
        requests_data = [
            {
                'citizen_id': citizen1.id,
                'request_type': 'صيانة الطرق',
                'description': 'يوجد حفرة كبيرة في الطريق أمام المنزل تحتاج إلى إصلاح عاجل',
                'location': 'POINT(41.4677 20.0129)',  # الباحة
                'status': 'Submitted'
            },
            {
                'citizen_id': citizen2.id,
                'request_type': 'إنارة الشوارع',
                'description': 'عمود الإنارة في الشارع لا يعمل منذ أسبوع',
                'location': 'POINT(41.4700 20.0150)',
                'status': 'Under Review',
                'assigned_to': staff1.id
            },
            {
                'citizen_id': citizen1.id,
                'request_type': 'النظافة العامة',
                'description': 'تراكم القمامة في الحي ولم يتم جمعها منذ عدة أيام',
                'location': 'POINT(41.4650 20.0100)',
                'status': 'In Progress',
                'assigned_to': staff2.id
            },
            {
                'citizen_id': citizen2.id,
                'request_type': 'الحدائق والمتنزهات',
                'description': 'الحديقة العامة تحتاج إلى صيانة وتنظيف',
                'location': 'POINT(41.4720 20.0180)',
                'status': 'Completed',
                'assigned_to': staff2.id
            },
            {
                'citizen_id': citizen1.id,
                'request_type': 'مشاكل البنية التحتية',
                'description': 'انقطاع في شبكة المياه في المنطقة',
                'location': 'POINT(41.4680 20.0120)',
                'status': 'Submitted'
            }
        ]
        
        for req_data in requests_data:
            service_request = ServiceRequest(**req_data)
            db.session.add(service_request)
        
        db.session.commit()
        
        print("تم إنشاء البيانات التجريبية بنجاح!")
        print("\nبيانات تسجيل الدخول:")
        print("المواطنون:")
        print("  - اسم المستخدم: ahmed_citizen، كلمة المرور: password123")
        print("  - اسم المستخدم: fatima_citizen، كلمة المرور: password123")
        print("الموظفون:")
        print("  - اسم المستخدم: mohammed_staff، كلمة المرور: staff123")
        print("  - اسم المستخدم: sara_staff، كلمة المرور: staff123")

if __name__ == '__main__':
    create_sample_data()

