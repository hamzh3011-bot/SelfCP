from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import (
    Announcement,
    Assignment,
    Attendance,
    Grade,
    LiveSession,
    SchoolClass,
    Student,
    Submission,
    Subject,
    Teacher,
    TimetableSlot,
    Tuition,
    User,
)
from ..security import require_roles
from .common import (
    attendance_stats,
    build_report_card,
    build_student_rows,
    class_name,
    full_name,
    student_for_user,
    teacher_class_ids,
    teacher_for_user,
)

router = APIRouter(prefix="/panels", tags=["panels"])

DAY_LABELS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"]
PERIOD_LABELS = ["زنگ اول", "زنگ دوم", "زنگ سوم", "زنگ چهارم", "زنگ پنجم"]


def persian_day(value: date) -> int:
    return {5: 0, 6: 1, 0: 2, 1: 3, 2: 4, 3: 5, 4: 6}[value.weekday()]


def schedule_for_class(db: Session, class_id: int | None) -> list[dict]:
    if not class_id:
        return []
    slots = (
        db.query(TimetableSlot)
        .filter(TimetableSlot.class_id == class_id)
        .order_by(TimetableSlot.day, TimetableSlot.period)
        .all()
    )
    subjects = {s.id: s for s in db.query(Subject).all()}
    teachers = {t.id: t.full_name for t in db.query(Teacher).all()}
    return [
        {
            "day": slot.day,
            "day_label": DAY_LABELS[slot.day],
            "period": slot.period,
            "period_label": PERIOD_LABELS[slot.period - 1],
            "subject": subjects[slot.subject_id].name if slot.subject_id in subjects else "—",
            "teacher": teachers.get(subjects[slot.subject_id].teacher_id or 0, "—") if slot.subject_id in subjects else "—",
        }
        for slot in slots
    ]


def _announcements(db: Session, role: str) -> list[dict]:
    allowed = {"teacher": ["همه", "معلمان"], "student": ["همه", "دانش‌آموزان"], "parent": ["همه", "والدین"]}.get(
        role, ["همه"]
    )
    items = (
        db.query(Announcement)
        .filter(or_(*[Announcement.audience == item for item in allowed]))
        .order_by(Announcement.pinned.desc(), Announcement.created_at.desc())
        .limit(4)
        .all()
    )
    return [
        {"id": a.id, "title": a.title, "body": a.body, "audience": a.audience, "pinned": a.pinned, "created_at": a.created_at}
        for a in items
    ]


def _student_payload(db: Session, student: Student) -> dict:
    report = build_report_card(db, student)
    stats = attendance_stats(db, student.id)
    today_index = persian_day(date.today())
    schedule = [row for row in schedule_for_class(db, student.class_id) if row["day"] == today_index]

    assignments = (
        db.query(Assignment)
        .filter(Assignment.class_id == student.class_id)
        .order_by(Assignment.due_date)
        .all()
    )
    submissions = {
        s.assignment_id: s for s in db.query(Submission).filter(Submission.student_id == student.id).all()
    }
    subjects = {s.id: s.name for s in db.query(Subject).all()}
    upcoming = []
    for item in assignments:
        record = submissions.get(item.id)
        if record and record.status == "انجام شد":
            continue
        if item.due_date < date.today() - timedelta(days=7):
            continue
        upcoming.append(
            {
                "id": item.id,
                "title": item.title,
                "kind": item.kind,
                "subject": subjects.get(item.subject_id, "—"),
                "due_date": item.due_date,
                "status": record.status if record else "در انتظار",
                "overdue": item.due_date < date.today(),
            }
        )

    recent_grades = (
        db.query(Grade, Subject)
        .join(Subject, Subject.id == Grade.subject_id)
        .filter(Grade.student_id == student.id)
        .order_by(Grade.created_at.desc(), Grade.id.desc())
        .limit(6)
        .all()
    )
    remaining = (
        db.query(func.sum(Tuition.amount - Tuition.paid_amount)).filter(Tuition.student_id == student.id).scalar() or 0
    )
    next_session = (
        db.query(LiveSession)
        .filter(LiveSession.class_id == student.class_id, LiveSession.starts_at >= date.today())
        .order_by(LiveSession.starts_at)
        .first()
    )
    return {
        "student": {
            "id": student.id,
            "full_name": full_name(student),
            "first_name": student.first_name,
            "class_name": class_name(db, student.class_id),
            "grade": student.grade,
            "student_code": student.student_code,
        },
        "stats": {
            "average": report.average,
            "rank": report.rank,
            "class_size": report.class_size,
            "attendance_rate": stats["rate"],
            "present": stats["present"],
            "absent": stats["absent"],
            "late": stats["late"],
            "tuition_remaining": int(remaining),
        },
        "today_schedule": schedule,
        "upcoming": upcoming[:5],
        "recent_grades": [
            {"subject": subject.name, "score": round(grade.score, 1), "term": grade.term}
            for grade, subject in recent_grades
        ],
        "report_summary": [{"subject": row.subject, "final": row.final} for row in report.rows if row.final is not None],
        "announcements": _announcements(db, "student"),
        "next_session": (
            {
                "id": next_session.id,
                "title": next_session.title,
                "starts_at": next_session.starts_at,
                "join_code": next_session.join_code,
            }
            if next_session
            else None
        ),
    }


@router.get("/teacher")
def teacher_panel(
    user: User = Depends(require_roles("teacher")),
    db: Session = Depends(get_db),
):
    teacher = teacher_for_user(db, user)
    if teacher is None:
        raise HTTPException(status_code=403, detail="پرونده معلم برای این حساب ثبت نشده است.")
    subjects = db.query(Subject).filter(Subject.teacher_id == teacher.id).all()
    class_ids = sorted({s.class_id for s in subjects if s.class_id})
    classes = {c.id: c for c in db.query(SchoolClass).filter(SchoolClass.id.in_(class_ids)).all()}
    students = (
        db.query(Student)
        .filter(Student.class_id.in_(class_ids), Student.is_archived.is_(False))
        .all()
    )
    student_ids = [s.id for s in students]
    ungraded = (
        db.query(func.count(Submission.id))
        .join(Assignment, Assignment.id == Submission.assignment_id)
        .filter(Assignment.teacher_id == teacher.id, Submission.score.is_(None), Submission.status != "در انتظار")
        .scalar()
        or 0
    )
    today_index = persian_day(date.today())
    slots = (
        db.query(TimetableSlot, Subject, SchoolClass)
        .join(Subject, Subject.id == TimetableSlot.subject_id)
        .join(SchoolClass, SchoolClass.id == TimetableSlot.class_id)
        .filter(Subject.teacher_id == teacher.id, TimetableSlot.day == today_index)
        .order_by(TimetableSlot.period)
        .all()
    )
    today_attendance = (
        db.query(Attendance.status, func.count(Attendance.id))
        .filter(Attendance.student_id.in_(student_ids), Attendance.day == date.today())
        .group_by(Attendance.status)
        .all()
    )
    att = {status: total for status, total in today_attendance}
    recent = (
        db.query(Assignment)
        .filter(Assignment.teacher_id == teacher.id)
        .order_by(Assignment.due_date.desc())
        .limit(5)
        .all()
    )
    subject_names = {s.id: s.name for s in subjects}
    class_names = {c.id: c.name for c in classes.values()}
    class_summary = []
    for class_id in class_ids:
        members = [s for s in students if s.class_id == class_id]
        class_summary.append(
            {
                "id": class_id,
                "name": class_names.get(class_id, "—"),
                "grade": classes[class_id].grade if class_id in classes else 0,
                "student_count": len(members),
                "subjects": [s.name for s in subjects if s.class_id == class_id],
            }
        )
    return {
        "teacher": {"id": teacher.id, "full_name": teacher.full_name, "specialty": teacher.specialty},
        "stats": {
            "classes": len(class_ids),
            "students": len(students),
            "subjects": len(subjects),
            "ungraded": int(ungraded),
            "today_lessons": len(slots),
        },
        "classes": class_summary,
        "today_schedule": [
            {
                "period": slot.period,
                "period_label": PERIOD_LABELS[slot.period - 1],
                "subject": subject.name,
                "class_name": cls.name,
            }
            for slot, subject, cls in slots
        ],
        "recent_assignments": [
            {
                "id": a.id,
                "title": a.title,
                "kind": a.kind,
                "subject": subject_names.get(a.subject_id, "—"),
                "class_name": class_names.get(a.class_id, "—"),
                "due_date": a.due_date,
            }
            for a in recent
        ],
        "attendance_today": {
            "present": att.get("present", 0),
            "absent": att.get("absent", 0),
            "late": att.get("late", 0),
        },
        "announcements": _announcements(db, "teacher"),
    }


@router.get("/teacher/classes")
def teacher_classes(
    user: User = Depends(require_roles("teacher")),
    db: Session = Depends(get_db),
):
    teacher = teacher_for_user(db, user)
    if teacher is None:
        raise HTTPException(status_code=403, detail="پرونده معلم برای این حساب ثبت نشده است.")
    subjects = db.query(Subject).filter(Subject.teacher_id == teacher.id).all()
    class_ids = sorted({s.class_id for s in subjects if s.class_id})
    classes = db.query(SchoolClass).filter(SchoolClass.id.in_(class_ids)).order_by(SchoolClass.name).all()
    result = []
    for cls in classes:
        students = (
            db.query(Student)
            .filter(Student.class_id == cls.id, Student.is_archived.is_(False))
            .order_by(Student.last_name, Student.first_name)
            .all()
        )
        result.append(
            {
                "id": cls.id,
                "name": cls.name,
                "grade": cls.grade,
                "student_count": len(students),
                "subjects": [{"id": s.id, "name": s.name, "weekly_hours": s.weekly_hours} for s in subjects if s.class_id == cls.id],
                "students": [row.model_dump() for row in build_student_rows(db, students)],
                "schedule": [row for row in schedule_for_class(db, cls.id)],
            }
        )
    return result


@router.get("/student")
def student_panel(
    user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = student_for_user(db, user)
    if student is None:
        raise HTTPException(status_code=403, detail="پرونده دانش‌آموزی برای این حساب ثبت نشده است.")
    return _student_payload(db, student)


@router.get("/student/schedule")
def student_schedule(
    user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = student_for_user(db, user)
    if student is None:
        raise HTTPException(status_code=403, detail="پرونده دانش‌آموزی یافت نشد.")
    rows = schedule_for_class(db, student.class_id)
    days = []
    for index in range(5):
        days.append(
            {
                "day": index,
                "label": DAY_LABELS[index],
                "items": [row for row in rows if row["day"] == index],
            }
        )
    return {"class_name": class_name(db, student.class_id), "days": days}


@router.get("/student/assignments")
def student_assignments(
    user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    student = student_for_user(db, user)
    if student is None:
        raise HTTPException(status_code=403, detail="پرونده دانش‌آموزی یافت نشد.")
    assignments = (
        db.query(Assignment)
        .filter(Assignment.class_id == student.class_id)
        .order_by(Assignment.due_date.desc())
        .all()
    )
    subjects = {s.id: s.name for s in db.query(Subject).all()}
    submissions = {
        s.assignment_id: s for s in db.query(Submission).filter(Submission.student_id == student.id).all()
    }
    return [
        {
            "id": a.id,
            "title": a.title,
            "description": a.description,
            "kind": a.kind,
            "subject": subjects.get(a.subject_id, "—"),
            "due_date": a.due_date,
            "max_score": a.max_score,
            "status": submissions[a.id].status if a.id in submissions else "در انتظار",
            "score": submissions[a.id].score if a.id in submissions else None,
            "overdue": a.due_date < date.today() and (a.id not in submissions or submissions[a.id].status != "انجام شد"),
        }
        for a in assignments
    ]


@router.get("/student/attendance")
def student_attendance(
    user: User = Depends(require_roles("student", "parent")),
    db: Session = Depends(get_db),
):
    student = student_for_user(db, user)
    if student is None:
        raise HTTPException(status_code=403, detail="پرونده دانش‌آموزی یافت نشد.")
    cutoff = date.today() - timedelta(days=45)
    records = (
        db.query(Attendance)
        .filter(Attendance.student_id == student.id, Attendance.day >= cutoff)
        .order_by(Attendance.day.desc())
        .all()
    )
    return {
        "student_name": full_name(student),
        "class_name": class_name(db, student.class_id),
        "summary": attendance_stats(db, student.id),
        "records": [{"day": r.day, "status": r.status} for r in records],
    }


@router.get("/student/report")
def student_report(
    user: User = Depends(require_roles("student", "parent")),
    db: Session = Depends(get_db),
):
    student = student_for_user(db, user)
    if student is None:
        raise HTTPException(status_code=403, detail="پرونده دانش‌آموزی یافت نشد.")
    return build_report_card(db, student)


@router.get("/parent")
def parent_panel(
    user: User = Depends(require_roles("parent")),
    db: Session = Depends(get_db),
):
    student = student_for_user(db, user)
    if student is None:
        raise HTTPException(status_code=403, detail="پرونده فرزند برای این حساب ثبت نشده است.")
    payload = _student_payload(db, student)
    payload["announcements"] = _announcements(db, "parent")
    subjects = db.query(Subject).filter(Subject.class_id == student.class_id).all()
    teachers = {t.id: t for t in db.query(Teacher).all()}
    payload["teachers"] = [
        {
            "name": teachers[s.teacher_id].full_name if s.teacher_id in teachers else "—",
            "specialty": teachers[s.teacher_id].specialty if s.teacher_id in teachers else "",
            "subject": s.name,
            "user_id": teachers[s.teacher_id].user_id if s.teacher_id in teachers else None,
        }
        for s in subjects
    ]
    bills = db.query(Tuition).filter(Tuition.student_id == student.id).all()
    payload["tuition"] = {
        "total": int(sum(b.amount for b in bills)),
        "paid": int(sum(b.paid_amount for b in bills)),
        "remaining": int(sum(max(b.amount - b.paid_amount, 0) for b in bills)),
        "count": len(bills),
    }
    return payload


@router.get("/parent/report")
def parent_report(
    user: User = Depends(require_roles("parent")),
    db: Session = Depends(get_db),
):
    student = student_for_user(db, user)
    if student is None:
        raise HTTPException(status_code=403, detail="پرونده فرزند یافت نشد.")
    return build_report_card(db, student)


@router.get("/parent/attendance")
def parent_attendance(
    user: User = Depends(require_roles("parent")),
    db: Session = Depends(get_db),
):
    return student_attendance(user, db)


@router.get("/parent/tuition")
def parent_tuition(
    user: User = Depends(require_roles("parent")),
    db: Session = Depends(get_db),
):
    student = student_for_user(db, user)
    if student is None:
        raise HTTPException(status_code=403, detail="پرونده فرزند یافت نشد.")
    bills = db.query(Tuition).filter(Tuition.student_id == student.id).order_by(Tuition.due_date.desc()).all()
    return [
        {
            "id": bill.id,
            "title": bill.title,
            "amount": bill.amount,
            "paid_amount": bill.paid_amount,
            "remaining": max(bill.amount - bill.paid_amount, 0),
            "due_date": bill.due_date,
            "paid_at": bill.paid_at,
            "status": "پرداخت شده" if bill.paid_amount >= bill.amount else ("پرداخت جزئی" if bill.paid_amount > 0 else "در انتظار پرداخت"),
        }
        for bill in bills
    ]
