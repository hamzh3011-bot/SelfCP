import random
from datetime import date, datetime, timedelta

from sqlalchemy.orm import Session

from .models import (
    Assignment,
    LiveSession,
    Message,
    Resource,
    SchoolClass,
    SmsLog,
    Student,
    Submission,
    Subject,
    Teacher,
    TimetableSlot,
    Tuition,
    User,
)


def seed_extras_if_empty(db: Session) -> None:
    if db.query(TimetableSlot).count() > 0:
        return

    rng = random.Random(1406)
    classes = db.query(SchoolClass).order_by(SchoolClass.id).all()
    students = db.query(Student).all()
    teachers = {t.id: t for t in db.query(Teacher).all()}
    today = date.today()

    # ---------------------------------------------------------- weekly timetable
    for cls in classes:
        subjects = db.query(Subject).filter(Subject.class_id == cls.id).order_by(Subject.id).all()
        if not subjects:
            continue
        for day in range(5):
            for period in range(1, 5):
                subject = subjects[((day * 4) + (period - 1)) % len(subjects)]
                db.add(TimetableSlot(class_id=cls.id, day=day, period=period, subject_id=subject.id))

    # ---------------------------------------------------------- assignments
    titles = {
        "تکلیف": ["حل تمرین‌های فصل {n}", "کاربرگ مرور درس", "خلاصه‌نویسی درس"],
        "آزمون": ["آزمون میان‌ترم", "آزمونک کلاسی"],
        "پروژه": ["پروژه پژوهشی کلاسی"],
    }
    assignments: list[Assignment] = []
    for cls in classes:
        subjects = db.query(Subject).filter(Subject.class_id == cls.id).all()
        picks = rng.sample(subjects, k=min(3, len(subjects)))
        for index, subject in enumerate(picks):
            kind = ["تکلیف", "آزمون", "پروژه"][index % 3]
            title = rng.choice(titles[kind]).replace("{n}", str(rng.randint(1, 6)))
            assignment = Assignment(
                title=f"{title} — {subject.name}",
                description="مطابق توضیحات کلاس عمل کنید و پیش از مهلت مقرر پاسخ را تحویل دهید.",
                kind=kind,
                subject_id=subject.id,
                class_id=cls.id,
                teacher_id=subject.teacher_id,
                due_date=today + timedelta(days=rng.choice([-6, -2, 1, 3, 5, 8])),
                max_score=20,
            )
            db.add(assignment)
            assignments.append(assignment)
    db.flush()

    # ---------------------------------------------------------- submissions
    for assignment in assignments:
        members = [s for s in students if s.class_id == assignment.class_id]
        for student in members:
            roll = rng.random()
            if roll < 0.55:
                db.add(
                    Submission(
                        assignment_id=assignment.id,
                        student_id=student.id,
                        status="انجام شد",
                        score=round(rng.uniform(13, 20), 1),
                        submitted_at=datetime.now() - timedelta(days=rng.randint(0, 4)),
                    )
                )
            elif roll < 0.72:
                db.add(
                    Submission(
                        assignment_id=assignment.id,
                        student_id=student.id,
                        status="انجام شد",
                        submitted_at=datetime.now() - timedelta(days=rng.randint(0, 2)),
                    )
                )
            elif roll < 0.8:
                db.add(
                    Submission(
                        assignment_id=assignment.id,
                        student_id=student.id,
                        status="تأخیر",
                        score=round(rng.uniform(10, 18), 1),
                        submitted_at=datetime.now() - timedelta(days=rng.randint(1, 5)),
                    )
                )

    # ---------------------------------------------------------- tuition
    for student in students:
        db.add(
            Tuition(
                student_id=student.id,
                title="شهریه نیمسال اول",
                amount=rng.choice([4_500_000, 5_200_000, 6_000_000]),
                paid_amount=0,
                due_date=today - timedelta(days=rng.randint(20, 60)),
            )
        )
        db.add(
            Tuition(
                student_id=student.id,
                title="شهریه نیمسال دوم",
                amount=rng.choice([4_500_000, 5_200_000, 6_000_000]),
                paid_amount=0,
                due_date=today + timedelta(days=rng.randint(10, 45)),
            )
        )
    db.flush()
    for bill in db.query(Tuition).all():
        if bill.title == "شهریه نیمسال اول":
            bill.paid_amount = bill.amount
            bill.paid_at = datetime.now() - timedelta(days=rng.randint(5, 18))
            bill.method = "پرداخت آنلاین"

    # ---------------------------------------------------------- resources
    resource_titles = [
        ("جزوه", "جزوه خلاصه فصل اول"),
        ("ویدیو", "ویدیوی آموزشی حل تمرین"),
        ("لینک", "آزمون آنلاین تمرینی"),
        ("جزوه", "نمونه سؤال نیمسال"),
    ]
    for cls in classes:
        subjects = db.query(Subject).filter(Subject.class_id == cls.id).limit(4).all()
        for subject, (kind, title) in zip(subjects, resource_titles):
            db.add(
                Resource(
                    title=f"{title} — {subject.name}",
                    kind=kind,
                    subject_id=subject.id,
                    class_id=cls.id,
                    teacher_id=subject.teacher_id,
                    url="https://example.com/resource",
                )
            )

    # ---------------------------------------------------------- live sessions
    demo_student = students[0]
    demo_subjects = db.query(Subject).filter(Subject.class_id == demo_student.class_id).limit(3).all()
    for index, subject in enumerate(demo_subjects):
        start = datetime.now().replace(minute=0, second=0, microsecond=0) + timedelta(hours=index * 26 - 1)
        db.add(
            LiveSession(
                title=f"کلاس آنلاین {subject.name}",
                class_id=demo_student.class_id,
                subject_id=subject.id,
                teacher_id=subject.teacher_id,
                starts_at=start,
                duration_minutes=45,
                status="برنامه‌ریزی‌شده",
                join_code=f"HF{1000 + index}",
            )
        )

    # ---------------------------------------------------------- messages
    teacher_user = db.query(User).filter(User.role == "teacher").first()
    student_user = db.query(User).filter(User.role == "student").first()
    parent_user = db.query(User).filter(User.role == "parent").first()
    admin_user = db.query(User).filter(User.role == "admin").first()
    now = datetime.now()
    if teacher_user and parent_user:
        thread = [
            (teacher_user.id, parent_user.id, "سلام، وقت بخیر. ستایش در درس ریاضی پیشرفت خوبی داشته است.", 180),
            (parent_user.id, teacher_user.id, "سلام، ممنون از پیگیری شما. در خانه هم تمرین‌ها را انجام می‌دهد.", 165),
            (teacher_user.id, parent_user.id, "عالی است. لطفاً تمرین‌های فصل سه را تا پایان هفته مرور کند.", 150),
        ]
        for sender, recipient, body, minutes in thread:
            db.add(
                Message(
                    sender_user_id=sender,
                    recipient_user_id=recipient,
                    body=body,
                    is_read=minutes > 160,
                    created_at=now - timedelta(minutes=minutes),
                )
            )
    if teacher_user and student_user:
        db.add(
            Message(
                sender_user_id=student_user.id,
                recipient_user_id=teacher_user.id,
                body="سلام خانم رضایی، در تمرین شماره ۵ فصل دوم سؤال داشتم.",
                created_at=now - timedelta(hours=5),
            )
        )
        db.add(
            Message(
                sender_user_id=teacher_user.id,
                recipient_user_id=student_user.id,
                body="سلام ستایش جان، فردا سر کلاس با هم مرور می‌کنیم.",
                is_read=True,
                created_at=now - timedelta(hours=4),
            )
        )
    if admin_user and teacher_user:
        db.add(
            Message(
                sender_user_id=admin_user.id,
                recipient_user_id=teacher_user.id,
                body="با سلام، لطفاً نمرات میان‌ترم تا پایان هفته در سامانه ثبت شود.",
                created_at=now - timedelta(hours=20),
            )
        )

    # ---------------------------------------------------------- sms logs
    sms_samples = [
        ("حسین محمدی", "09124567890", "اولیای گرامی، جلسه اولیاء و مربیان پنجشنبه ساعت ۱۶ برگزار می‌شود.", "جلسه اولیا"),
        ("زهرا محمدی", "09124567891", "نمرات میان‌ترم فرزند شما در سامانه ثبت شد.", "ثبت نمرات"),
        ("رضا کریمی", "09121112233", "غیبت فرزند شما امروز ثبت شد. لطفاً پیگیری کنید.", "غیبت"),
        ("مریم احمدی", "09123334455", "شهریه نیمسال دوم سررسید شده است.", "شهریه"),
        ("علی رضایی", "09125556677", "اطلاعیه اردوی علمی در سامانه منتشر شد.", "اطلاعیه"),
    ]
    for name, mobile, body, event in sms_samples:
        db.add(
            SmsLog(
                recipient_name=name,
                mobile=mobile,
                body=body,
                event=event,
                status="ارسال شد",
                created_at=now - timedelta(hours=rng.randint(2, 70)),
            )
        )

    db.commit()


def ensure_demo_links(db: Session) -> None:
    """Keep the demo teacher teaching the demo student's class so panels line up."""
    teacher_user = db.query(User).filter(User.username == "teacher").first()
    student_user = db.query(User).filter(User.username == "student").first()
    if not teacher_user or not student_user:
        return
    teacher = db.query(Teacher).filter(Teacher.user_id == teacher_user.id).first()
    student = db.query(Student).filter(Student.user_id == student_user.id).first()
    if not teacher or not student or not student.class_id:
        return
    subject = (
        db.query(Subject)
        .filter(Subject.class_id == student.class_id, Subject.name == "ریاضی")
        .first()
    )
    if subject and subject.teacher_id != teacher.id:
        subject.teacher_id = teacher.id
        db.commit()
