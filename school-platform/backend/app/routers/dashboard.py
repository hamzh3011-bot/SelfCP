from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..config import ACADEMIC_YEAR, SCHOOL_LEVEL, SCHOOL_NAME
from ..database import get_db
from ..models import Activity, Announcement, Attendance, Grade, PerformanceSnapshot, SchoolClass, Student, Teacher
from ..schemas import (
    ActivityOut,
    AnnouncementOut,
    AttendanceStat,
    DashboardOut,
    GradeStat,
    TopStudent,
    TrendPoint,
)
from ..security import require_roles

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

GRADE_LABELS = {7: "هفتم", 8: "هشتم", 9: "نهم"}


@router.get("/admin", response_model=DashboardOut)
def admin_dashboard(
    _: object = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    student_count = db.query(func.count(Student.id)).filter(Student.is_archived.is_(False)).scalar() or 0
    teacher_count = db.query(func.count(Teacher.id)).filter(Teacher.is_archived.is_(False)).scalar() or 0
    class_count = db.query(func.count(SchoolClass.id)).filter(SchoolClass.is_archived.is_(False)).scalar() or 0
    average_score = db.query(func.avg(Grade.score)).scalar() or 0

    today = date.today()
    attendance_rows = (
        db.query(Attendance.status, func.count(Attendance.id))
        .filter(Attendance.day == today)
        .group_by(Attendance.status)
        .all()
    )
    counts = {status: total for status, total in attendance_rows}
    attendance = AttendanceStat(
        present=counts.get("present", 0),
        absent=counts.get("absent", 0),
        late=counts.get("late", 0),
        total=sum(counts.values()),
    )

    grade_stats = []
    for grade in (7, 8, 9):
        students_q = db.query(func.count(Student.id)).filter(
            Student.grade == grade, Student.is_archived.is_(False)
        )
        students = students_q.scalar() or 0
        avg = (
            db.query(func.avg(Grade.score))
            .join(Student, Student.id == Grade.student_id)
            .filter(Student.grade == grade)
            .scalar()
            or 0
        )
        grade_stats.append(
            GradeStat(grade=grade, label=GRADE_LABELS[grade], students=students, average=round(float(avg), 1))
        )

    trend = [
        TrendPoint(month=row.month_label, average=round(row.average, 1))
        for row in db.query(PerformanceSnapshot).order_by(PerformanceSnapshot.sort_order).all()
    ]

    activities = [
        ActivityOut.model_validate(a)
        for a in db.query(Activity).order_by(Activity.created_at.desc()).limit(8).all()
    ]

    announcements = [
        AnnouncementOut.model_validate(a)
        for a in db.query(Announcement)
        .order_by(Announcement.pinned.desc(), Announcement.created_at.desc())
        .limit(4)
        .all()
    ]

    top_rows = (
        db.query(
            Student.first_name,
            Student.last_name,
            SchoolClass.name,
            func.avg(Grade.score).label("avg"),
        )
        .join(Grade, Grade.student_id == Student.id)
        .join(SchoolClass, SchoolClass.id == Student.class_id)
        .filter(Student.is_archived.is_(False))
        .group_by(Student.id)
        .order_by(func.avg(Grade.score).desc())
        .limit(5)
        .all()
    )
    top_students = [
        TopStudent(name=f"{r.first_name} {r.last_name}", class_name=r.name, average=round(float(r.avg), 1))
        for r in top_rows
    ]

    return DashboardOut(
        school_name=SCHOOL_NAME,
        school_level=SCHOOL_LEVEL,
        academic_year=ACADEMIC_YEAR,
        student_count=student_count,
        teacher_count=teacher_count,
        class_count=class_count,
        average_score=round(float(average_score), 1),
        attendance=attendance,
        grade_stats=grade_stats,
        trend=trend,
        activities=activities,
        announcements=announcements,
        top_students=top_students,
    )
