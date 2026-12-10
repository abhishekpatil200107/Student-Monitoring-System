import datetime
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone

from departments.models import Department
from classes.models import Class
from faculty.models import Faculty
from students.models import Student

User = get_user_model()


class Command(BaseCommand):
    help = "Seeds initial demo data (departments, classes, admin, faculty, student) for production/Render deployment."

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE("Seeding departments and classes..."))

        # 1. Departments
        cse, _ = Department.objects.get_or_create(
            code="CSE",
            defaults={"name": "Computer Science", "status": True},
        )
        mca, _ = Department.objects.get_or_create(
            code="MCA",
            defaults={"name": "Master of Computer Applications", "status": True},
        )
        bca, _ = Department.objects.get_or_create(
            code="BCA",
            defaults={"name": "Bachelor of Computer Applications", "status": True},
        )
        mba, _ = Department.objects.get_or_create(
            code="MBA",
            defaults={"name": "Master of Business Administration", "status": True},
        )

        # 2. Classes
        cls_mca_fy, _ = Class.objects.get_or_create(
            name="MCA Year 1 Div A",
            defaults={"department": mca, "year": "FY", "division": "A", "status": True},
        )
        cls_cse_sy, _ = Class.objects.get_or_create(
            name="CSE Year 2 Div A",
            defaults={"department": cse, "year": "SY", "division": "A", "status": True},
        )
        cls_bca_fy, _ = Class.objects.get_or_create(
            name="BCA Year 1 Div A",
            defaults={"department": bca, "year": "FY", "division": "A", "status": True},
        )

        self.stdout.write(self.style.NOTICE("Seeding demo user accounts..."))

        # 3. Admin Account: admin / admin@123
        admin_user, created = User.objects.get_or_create(
            username="admin",
            defaults={
                "email": "admin@sms.com",
                "first_name": "System",
                "last_name": "Admin",
                "role": User.Role.ADMIN,
                "account_status": User.AccountStatus.ACTIVE,
                "is_staff": True,
                "is_superuser": True,
            },
        )
        admin_user.set_password("admin@123")
        admin_user.role = User.Role.ADMIN
        admin_user.account_status = User.AccountStatus.ACTIVE
        admin_user.is_staff = True
        admin_user.is_superuser = True
        admin_user.save()
        self.stdout.write(self.style.SUCCESS("✓ Admin user 'admin' ready (pwd: admin@123)"))

        # 4. Admin Account: abhishek / akash@123
        abhi_user, created = User.objects.get_or_create(
            username="abhishek",
            defaults={
                "email": "abhishekpatil200107@gmail.com",
                "first_name": "Abhishek",
                "last_name": "Patil",
                "role": User.Role.ADMIN,
                "account_status": User.AccountStatus.ACTIVE,
                "is_staff": True,
                "is_superuser": True,
            },
        )
        abhi_user.set_password("akash@123")
        abhi_user.role = User.Role.ADMIN
        abhi_user.account_status = User.AccountStatus.ACTIVE
        abhi_user.is_staff = True
        abhi_user.is_superuser = True
        abhi_user.save()
        self.stdout.write(self.style.SUCCESS("✓ Admin user 'abhishek' ready (pwd: akash@123)"))

        # 5. Faculty Account: akashpatil / akash@123
        fac_user, created = User.objects.get_or_create(
            username="akashpatil",
            defaults={
                "email": "akash@gmail.com",
                "first_name": "Akash",
                "last_name": "Patil",
                "role": User.Role.FACULTY,
                "account_status": User.AccountStatus.ACTIVE,
                "is_staff": False,
            },
        )
        fac_user.set_password("akash@123")
        fac_user.role = User.Role.FACULTY
        fac_user.account_status = User.AccountStatus.ACTIVE
        fac_user.save()

        # Faculty Profile
        faculty_obj, f_created = Faculty.objects.get_or_create(
            email="akash@gmail.com",
            defaults={
                "user": fac_user,
                "employee_id": "12",
                "name": "Prof. Akash Patil",
                "phone": "9876543210",
                "department": "Master of Computer Applications",
                "designation": "Professor",
                "qualification": "PhD in Computer Science",
                "experience": 5,
                "joining_date": datetime.date(2023, 7, 19),
                "status": "Active",
                "department_relation": mca,
            },
        )
        if faculty_obj.user != fac_user:
            faculty_obj.user = fac_user
            faculty_obj.save()
        faculty_obj.assigned_classes.add(cls_mca_fy)
        self.stdout.write(self.style.SUCCESS("✓ Faculty user 'akashpatil' ready (pwd: akash@123)"))

        # 6. Student Account: test.student.flow@college.edu / StudentSecret123
        stu_user, created = User.objects.get_or_create(
            username="test.student.flow@college.edu",
            defaults={
                "email": "test.student.flow@college.edu",
                "first_name": "Pooja",
                "last_name": "Sharma",
                "role": User.Role.STUDENT,
                "account_status": User.AccountStatus.ACTIVE,
            },
        )
        stu_user.set_password("StudentSecret123")
        stu_user.role = User.Role.STUDENT
        stu_user.account_status = User.AccountStatus.ACTIVE
        stu_user.save()

        student_obj, s_created = Student.objects.get_or_create(
            roll_no="MCA-FLOW-001",
            defaults={
                "user": stu_user,
                "name": "Pooja Sharma",
                "email": "test.student.flow@college.edu",
                "phone": "9876543299",
                "department": "Master of Computer Applications",
                "year": "FY",
                "division": "A",
                "department_relation": mca,
                "class_relation": cls_mca_fy,
                "approval_status": "APPROVED",
                "status": "Active",
                "attendance": 90,
            },
        )
        if student_obj.user != stu_user:
            student_obj.user = stu_user
            student_obj.save()
        self.stdout.write(self.style.SUCCESS("✓ Student user 'test.student.flow@college.edu' ready (pwd: StudentSecret123)"))

        # 7. Student Account: rohit / StudentSecret123
        for r_user in User.objects.filter(email__iexact="rohit@gmail.com"):
            r_user.set_password("StudentSecret123")
            r_user.role = User.Role.STUDENT
            r_user.account_status = User.AccountStatus.ACTIVE
            r_user.is_active = True
            r_user.save()

        rohit_user, created = User.objects.get_or_create(
            username="rohit",
            defaults={
                "email": "rohit@gmail.com",
                "first_name": "Rohit",
                "last_name": "Patil",
                "role": User.Role.STUDENT,
                "account_status": User.AccountStatus.ACTIVE,
            },
        )
        rohit_user.set_password("StudentSecret123")
        rohit_user.role = User.Role.STUDENT
        rohit_user.account_status = User.AccountStatus.ACTIVE
        rohit_user.is_active = True
        rohit_user.save()

        rohit_obj, r_created = Student.objects.get_or_create(
            roll_no="CSE004",
            defaults={
                "user": rohit_user,
                "name": "Rohit Patil",
                "email": "rohit@gmail.com",
                "phone": "9226706872",
                "department": "Computer Science",
                "year": "SY",
                "division": "A",
                "department_relation": cse,
                "class_relation": cls_cse_sy,
                "approval_status": "APPROVED",
                "status": "Active",
                "attendance": 85,
            },
        )
        if rohit_obj.user != rohit_user:
            rohit_obj.user = rohit_user
            rohit_obj.save()
        self.stdout.write(self.style.SUCCESS("✓ Student user 'rohit' ready (pwd: StudentSecret123)"))

        self.stdout.write(self.style.SUCCESS("\n🎉 All demo users, departments, and classes seeded successfully!"))
