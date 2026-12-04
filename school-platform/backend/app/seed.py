import random
from datetime import date, datetime, timedelta

from sqlalchemy.orm import Session

from .models import (
    Activity,
    Announcement,
    Attendance,
    Grade,
    PerformanceSnapshot,
    SchoolClass,
    Student,
    Subject,
    Teacher,
    User,
)
from .security import hash_password

FIRST_NAMES = [
    "زهرا", "فاطمه", "مریم", "نرگس", "ستایش", "مبینا", "هستی", "یسنا", "آوا", "ریحانه",
    "سارا", "نیایش", "مهسا", "پریسا", "الهام", "کوثر", "معصومه", "حدیث", "بهاره", "شیدا",
    "زینب", "ملیکا", "رها", "آناهیتا", "درسا", "نازنین‌زهرا", "فاطمه‌زهرا", "سمانه", "طهورا",
    "نگار", "هانیه", "ساحل", "یلدا", "آرزو", "راضیه", "سوگند", "غزل", "فرشته", "کیمیا",
    "محیا", "نازنین", "هدیه", "ونوس", "بهناز", "شقایق", "مهتاب", "پرستو", "سپیده",
]

LAST_NAMES = [
    "محمدی", "حسینی", "رضایی", "کریمی", "موسوی", "احمدی", "صادقی", "نوری", "شریفی", "کاظمی",
    "جعفری", "مرادی", "ابراهیمی", "طاهری", "یوسفی", "زارعی", "سلطانی", "اکبری", "رحیمی",
    "قاسمی", "هاشمی", "امینی", "فرهادی", "نیک‌نام", "خسروی", "شیرازی", "قربانی", "مهدوی",
    "رستمی", "صفری", "بهرامی", "دانش", "عزیزی", "ملکی", "توکلی", "بابایی",
]

MALE_FIRST = ["علی", "محمد", "رضا", "حسین", "امیر", "مهدی", "سعید", "حامد", "بابک", "کامران"]

TEACHERS = [
    ("مریم", "رضایی", "ریاضی"),
    ("سمیرا", "کاظمی", "ریاضی"),
    ("فاطمه", "موسوی", "علوم تجربی"),
    ("شبنم", "احمدی", "علوم تجربی"),
    ("پروین", "شریفی", "ادبیات فارسی"),
    ("لیلا", "نوری", "ادبیات فارسی"),
    ("سمیه", "جعفری", "عربی"),
    ("مهدیه", "قاسمی", "زبان انگلیسی"),
    ("نفیسه", "هاشمی", "زبان انگلیسی"),
    ("اعظم", "کریمی", "مطالعات اجتماعی"),
    ("طاهره", "امینی", "پیام‌های آسمان"),
    ("شهلا", "فرهادی", "فرهنگ و هنر"),
    ("حمید", "مهدوی", "تربیت بدنی"),
    ("سعید", "نیک‌نام", "کار و فناوری"),
]

SUBJECTS = [
    "ریاضی", "علوم تجربی", "ادبیات فارسی", "عربی",
    "زبان انگلیسی", "مطالعات اجتماعی", "پیام‌های آسمان", "فرهنگ و هنر",
]

GRADE_LABELS = {7: "هفتم", 8: "هشتم", 9: "نهم"}
CLASS_SUFFIX = ["الف", "ب"]

ANNOUNCEMENTS = [
    (
        "برنامه امتحانات میان‌ترم منتشر شد",
        "برنامه امتحانات میان‌ترم پایه‌های هفتم، هشتم و نهم در بخش تکالیف و آزمون‌ها قابل مشاهده است. لطفاً پیش از شروع آزمون‌ها، برنامه مطالعه فرزندتان را تنظیم کنید.",
        "والدین",
        True,
    ),
    (
        "جلسه اولیاء و مربیان",
        "جلسه اولیاء و مربیان روز پنجشنبه ساعت ۱۶ در سالن اجتماعات مدرسه برگزار می‌شود. حضور والدین گرامی موجب دلگرمی دانش‌آموزان است.",
        "والدین",
        False,
    ),
    (
        "اردوی علمی بازدید از پژوهشسرا",
        "دانش‌آموزان پایه نهم روز سه‌شنبه از پژوهشسرای دانش‌آموزی بازدید می‌کنند. رضایت‌نامه در پرونده دانش‌آموز بارگذاری شده است.",
        "دانش‌آموزان",
        False,
    ),
    (
        "به‌روزرسانی سامانه و پشتیبان‌گیری",
        "سامانه آموزشی مدرسه امشب از ساعت ۲۳ تا ۲۴ به‌روزرسانی می‌شود. در این بازه ممکن است دسترسی کوتاه‌مدت قطع شود.",
        "همه",
        False,
    ),
    (
        "تقدیر از دانش‌آموزان برتر آزمون ریاضی",
        "اسامی دانش‌آموزان برتر آزمون ریاضی پایه هشتم در تابلوی افتخارات مدرسه نصب شد. از تلاش همه دانش‌آموزان سپاسگزاریم.",
        "دانش‌آموزان",
        False,
    ),
]

ACTIVITIES = [
    ("مریم رضایی", "معلم", "نمرات آزمون ریاضی پایه هشتم الف را ثبت کرد", 8),
    ("زهرا موسوی", "مدیر", "اطلاعیه جلسه اولیاء و مربیان را منتشر کرد", 35),
    ("سمیرا کاظمی", "معلم", "حضور و غیاب کلاس نهم ب را تکمیل کرد", 62),
    ("زهرا موسوی", "مدیر", "دانش‌آموز جدیدی به کلاس هفتم ب افزود", 124),
    ("فاطمه موسوی", "معلم", "تکلیف علوم تجربی پایه هفتم را ثبت کرد", 188),
    ("زهرا موسوی", "مدیر", "کارنامه میان‌ترم پایه نهم را تأیید کرد", 1490),
    ("مهدیه قاسمی", "معلم", "پاسخ‌های آزمون زبان انگلیسی را بررسی کرد", 1610),
    ("زهرا موسوی", "مدیر", "گزارش ماهانه حضور و غیاب آبان را دریافت کرد", 2890),
]


def _phone(rng: random.Random) -> str:
    return "0912" + "".join(str(rng.randint(0, 9)) for _ in range(7))


def _name(rng: random.Random) -> tuple[str, str]:
    return rng.choice(FIRST_NAMES), rng.choice(LAST_NAMES)


def seed_if_empty(db: Session) -> None:
    if db.query(User).count() > 0:
        return

    rng = random.Random(1405)

    admin = User(
        username="admin",
        password_hash=hash_password("admin1234"),
        role="admin",
        full_name="زهرا موسوی",
        mobile="09121234567",
    )
    teacher_user = User(
        username="teacher",
        password_hash=hash_password("teacher1234"),
        role="teacher",
        full_name="مریم رضایی",
        mobile="09122345678",
    )
    student_user = User(
        username="student",
        password_hash=hash_password("student1234"),
        role="student",
        full_name="ستایش محمدی",
        mobile="09123456789",
    )
    parent_user = User(
        username="parent",
        password_hash=hash_password("parent1234"),
        role="parent",
        full_name="حسین محمدی",
        mobile="09124567890",
    )
    db.add_all([admin, teacher_user, student_user, parent_user])
    db.flush()

    teachers: list[Teacher] = []
    for idx, (first, last, specialty) in enumerate(TEACHERS):
        t = Teacher(
            full_name=f"{first} {last}",
            specialty=specialty,
            phone=_phone(rng),
            user_id=teacher_user.id if idx == 0 else None,
        )
        db.add(t)
        teachers.append(t)
    db.flush()

    by_specialty: dict[str, list[Teacher]] = {}
    for t in teachers:
        by_specialty.setdefault(t.specialty, []).append(t)

    classes: list[SchoolClass] = []
    for grade in (7, 8, 9):
        for suffix in CLASS_SUFFIX:
            cls = SchoolClass(
                name=f"{GRADE_LABELS[grade]} {suffix}",
                grade=grade,
                capacity=rng.choice([24, 26, 28, 30]),
                homeroom_teacher_id=rng.choice(teachers).id,
            )
            db.add(cls)
            classes.append(cls)
    db.flush()

    subjects: list[Subject] = []
    for cls in classes:
        for subject_name in SUBJECTS:
            teacher = rng.choice(by_specialty[subject_name])
            s = Subject(
                name=subject_name,
                grade=cls.grade,
                teacher_id=teacher.id,
                class_id=cls.id,
                weekly_hours=3 if subject_name in ("ریاضی", "ادبیات فارسی") else 2,
            )
            db.add(s)
            subjects.append(s)
    db.flush()

    students: list[Student] = []
    counter = 0
    for cls in classes:
        size = rng.randint(18, 22)
        for _ in range(size):
            counter += 1
            first, last = _name(rng)
            father_first = rng.choice(MALE_FIRST)
            mother_first = rng.choice(FIRST_NAMES)
            st = Student(
                student_code=f"{1400000 + counter}",
                first_name=first,
                last_name=last,
                grade=cls.grade,
                class_id=cls.id,
                father_name=f"{father_first} {last}",
                father_phone=_phone(rng),
                mother_name=f"{mother_first} {last}",
                mother_phone=_phone(rng),
            )
            db.add(st)
            students.append(st)
    db.flush()

    # Demo accounts are linked to the first student of the school
    demo_student = students[0]
    demo_student.first_name = "ستایش"
    demo_student.last_name = "محمدی"
    demo_student.father_name = "حسین محمدی"
    demo_student.mother_name = "زهرا محمدی"
    demo_student.user_id = student_user.id
    demo_student.parent_user_id = parent_user.id
    student_user.full_name = "ستایش محمدی"
    parent_user.full_name = "حسین محمدی"
    db.flush()

    subjects_by_grade: dict[int, list[Subject]] = {}
    for s in subjects:
        subjects_by_grade.setdefault(s.grade, []).append(s)

    terms = ["نیمسال اول", "نیمسال دوم"]
    for st in students:
        ability = rng.uniform(-2.2, 2.2)
        for subject in subjects_by_grade[st.grade]:
            base = rng.uniform(14.5, 19.2) + ability
            for term in terms:
                score = max(6.0, min(20.0, base + rng.uniform(-1.6, 1.6)))
                db.add(
                    Grade(
                        student_id=st.id,
                        subject_id=subject.id,
                        term=term,
                        score=round(score, 2),
                    )
                )

    # Attendance for the last 30 days (school days only, plus today for the demo)
    today = date.today()
    for offset in range(29, -1, -1):
        day = today - timedelta(days=offset)
        if day.weekday() == 4 and day != today:
            continue
        for st in students:
            roll = rng.random()
            status = "present" if roll < 0.91 else ("absent" if roll < 0.96 else "late")
            db.add(
                Attendance(
                    student_id=st.id,
                    class_id=st.class_id,
                    day=day,
                    status=status,
                )
            )

    now = datetime.now()
    for actor, role, action, minutes_ago in ACTIVITIES:
        db.add(
            Activity(
                actor_name=actor,
                actor_role=role,
                action=action,
                target="",
                created_at=now - timedelta(minutes=minutes_ago),
            )
        )

    for idx, (title, body, audience, pinned) in enumerate(ANNOUNCEMENTS):
        db.add(
            Announcement(
                title=title,
                body=body,
                audience=audience,
                author="زهرا موسوی",
                pinned=pinned,
                created_at=now - timedelta(days=idx * 2, hours=3),
            )
        )

    trend = [
        ("هفته اول", 16.1), ("هفته دوم", 16.5), ("هفته سوم", 16.2),
        ("هفته چهارم", 17.0), ("هفته پنجم", 17.4), ("هفته ششم", 17.1),
        ("هفته هفتم", 17.8), ("هفته هشتم", 18.1),
    ]
    for idx, (label, avg) in enumerate(trend):
        db.add(PerformanceSnapshot(month_label=label, average=avg, attendance_rate=94.0, sort_order=idx))

    db.commit()
