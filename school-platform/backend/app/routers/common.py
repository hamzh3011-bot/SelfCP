from datetime import date, datetime, timedelta

from fastapi import HTTPException
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from ..models import (
    Activity,
    Attendance,
    Grade,
    SchoolClass,
    Student,
    Subject,
    Teacher,
    User,
)
from ..schemas import ReportCard, ReportRow, StudentOut

TERMS = ("نیمسال اول", "نیمسال دوم")


def full_name(student: Student) -> str:
    return f"{student.first_name} {student.last_name}"


def class_name(db: Session, class_id: int | None) -> str:
    if not class_id:
        return "بدون کلاس"
    cls = db.get(SchoolClass, class_id)
    return cls.name if cls else "بدون کلاس"


def log_activity(db: Session, user: User, action: str, target: str = "") -> None:
    db.add(
        Activity(
            actor_name=user.full_name,
            actor_role={"admin": "مدیر", "teacher": "معلم", "student": "دانش‌آموز", "parent": "والدین"}.get(
                user.role, user.role
            ),
            action=action,
            target=target,
        )
    )


def teacher_for_user(db: Session, user: User) -> Teacher | None:
    return db.query(Teacher).filter(Teacher.user_id == user.id, Teacher.is_archived.is_(False)).first()


def student_for_user(db: Session, user: User) -> Student | None:
    if user.role == "student":
        return db.query(Student).filter(Student.user_id == user.id).first()
    if user.role == "parent":
        return db.query(Student).filter(Student.parent_user_id == user.id).first()
    return None


def teacher_subject_ids(db: Session, teacher_id: int) -> list[int]:
    return [row[0] for row in db.query(Subject.id).filter(Subject.teacher_id == teacher_id).all()]


def teacher_class_ids(db: Session, teacher_id: int) -> list[int]:
    rows = db.query(Subject.class_id).filter(Subject.teacher_id == teacher_id, Subject.class_id.isnot(None)).distinct()
    return [row[0] for row in rows.all()]


def ensure_subject_access(db: Session, user: User, subject_id: int) -> Subject:
    subject = db.get(Subject, subject_id)
    if subject is None:
        raise HTTPException(status_code=404, detail="درس یافت نشد.")
    if user.role == "admin":
        return subject
    if user.role == "teacher":
        teacher = teacher_for_user(db, user)
        if teacher and subject.teacher_id == teacher.id:
            return subject
    raise HTTPException(status_code=403, detail="دسترسی به این درس مجاز نیست.")


def ensure_class_access(db: Session, user: User, class_id: int) -> SchoolClass:
    cls = db.get(SchoolClass, class_id)
    if cls is None:
        raise HTTPException(status_code=404, detail="کلاس یافت نشد.")
    if user.role == "admin":
        return cls
    if user.role == "teacher":
        teacher = teacher_for_user(db, user)
        if teacher and class_id in teacher_class_ids(db, teacher.id):
            return cls
    raise HTTPException(status_code=403, detail="دسترسی به این کلاس مجاز نیست.")


def can_view_student(db: Session, user: User, student: Student) -> bool:
    if user.role == "admin":
        return True
    if user.role == "student" and student.user_id == user.id:
        return True
    if user.role == "parent" and student.parent_user_id == user.id:
        return True
    if user.role == "teacher":
        teacher = teacher_for_user(db, user)
        if teacher and student.class_id in teacher_class_ids(db, teacher.id):
            return True
    return False


def student_average(db: Session, student_id: int) -> float:
    value = db.query(func.avg(Grade.score)).filter(Grade.student_id == student_id).scalar()
    return round(float(value or 0), 1)


def attendance_stats(db: Session, student_id: int, days: int = 30) -> dict[str, float]:
    cutoff = date.today() - timedelta(days=days)
    rows = (
        db.query(Attendance.status, func.count(Attendance.id))
        .filter(Attendance.student_id == student_id, Attendance.day >= cutoff)
        .group_by(Attendance.status)
        .all()
    )
    counts = {status: total for status, total in rows}
    total = sum(counts.values())
    present = counts.get("present", 0)
    return {
        "present": present,
        "absent": counts.get("absent", 0),
        "late": counts.get("late", 0),
        "total": total,
        "rate": round((present / total) * 100, 1) if total else 0.0,
    }


def build_student_rows(db: Session, students: list[Student]) -> list[StudentOut]:
    if not students:
        return []
    ids = [s.id for s in students]
    avg_rows = dict(
        db.query(Grade.student_id, func.avg(Grade.score)).filter(Grade.student_id.in_(ids)).group_by(Grade.student_id).all()
    )
    cutoff = date.today() - timedelta(days=30)
    att_rows = (
        db.query(Attendance.student_id, Attendance.status, func.count(Attendance.id))
        .filter(Attendance.student_id.in_(ids), Attendance.day >= cutoff)
        .group_by(Attendance.student_id, Attendance.status)
        .all()
    )
    att: dict[int, dict[str, int]] = {}
    for student_id, status, total in att_rows:
        att.setdefault(student_id, {})[status] = total
    classes = {c.id: c.name for c in db.query(SchoolClass).all()}
    rows: list[StudentOut] = []
    for s in students:
        stats = att.get(s.id, {})
        total = sum(stats.values())
        rows.append(
            StudentOut(
                id=s.id,
                student_code=s.student_code,
                first_name=s.first_name,
                last_name=s.last_name,
                full_name=full_name(s),
                grade=s.grade,
                class_id=s.class_id,
                class_name=classes.get(s.class_id or 0, "بدون کلاس"),
                father_name=s.father_name,
                father_phone=s.father_phone,
                mother_name=s.mother_name,
                mother_phone=s.mother_phone,
                average=round(float(avg_rows.get(s.id) or 0), 1),
                attendance_rate=round((stats.get("present", 0) / total) * 100, 1) if total else 0.0,
                is_archived=s.is_archived,
            )
        )
    return rows


def build_report_card(db: Session, student: Student) -> ReportCard:
    subjects = db.query(Subject).filter(Subject.class_id == student.class_id).order_by(Subject.id).all()
    grades = db.query(Grade).filter(Grade.student_id == student.id).all()
    by_subject: dict[int, dict[str, float]] = {}
    for g in grades:
        by_subject.setdefault(g.subject_id, {})[g.term] = g.score
    rows: list[ReportRow] = []
    finals: list[float] = []
    for subject in subjects:
        scores = by_subject.get(subject.id, {})
        first = scores.get("نیمسال اول")
        second = scores.get("نیمسال دوم")
        values = [v for v in (first, second) if v is not None]
        final = round(sum(values) / len(values), 1) if values else None
        if final is not None:
            finals.append(final)
        teacher = db.get(Teacher, subject.teacher_id) if subject.teacher_id else None
        rows.append(
            ReportRow(
                subject_id=subject.id,
                subject=subject.name,
                teacher=teacher.full_name if teacher else "—",
                first_term=round(first, 1) if first is not None else None,
                second_term=round(second, 1) if second is not None else None,
                final=final,
            )
        )
    average = round(sum(finals) / len(finals), 1) if finals else 0.0
    classmates = db.query(Student).filter(Student.class_id == student.class_id, Student.is_archived.is_(False)).all()
    averages: list[tuple[int, float]] = []
    for mate in classmates:
        value = db.query(func.avg(Grade.score)).filter(Grade.student_id == mate.id).scalar()
        averages.append((mate.id, float(value or 0)))
    averages.sort(key=lambda item: item[1], reverse=True)
    rank = next((idx + 1 for idx, item in enumerate(averages) if item[0] == student.id), 0)
    return ReportCard(
        student_id=student.id,
        student_name=full_name(student),
        class_name=class_name(db, student.class_id),
        grade=student.grade,
        student_code=student.student_code,
        rows=rows,
        average=average,
        rank=rank,
        class_size=len(averages),
    )


def search_filter(query, search: str, columns):
    like = f"%{search.strip()}%"
    return query.filter(or_(*[column.like(like) for column in columns]))


def parse_day(value: str | None) -> date:
    if not value:
        return date.today()
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(status_code=400, detail="قالب تاریخ نامعتبر است.")
