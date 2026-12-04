from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Attendance, SchoolClass, Student, User
from ..schemas import AttendanceBulk, AttendanceDayOut, AttendanceRow, AttendanceSummaryRow
from ..security import require_roles
from .common import ensure_class_access, log_activity, parse_day

router = APIRouter(prefix="/attendance", tags=["attendance"])

STATUS_LABELS = {"present": "حاضر", "absent": "غایب", "late": "تأخیر"}


@router.get("", response_model=AttendanceDayOut)
def attendance_day(
    class_id: int,
    day: str | None = None,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    cls = ensure_class_access(db, user, class_id)
    target = parse_day(day)
    students = (
        db.query(Student)
        .filter(Student.class_id == class_id, Student.is_archived.is_(False))
        .order_by(Student.last_name, Student.first_name)
        .all()
    )
    records = {
        a.student_id: a.status
        for a in db.query(Attendance).filter(Attendance.class_id == class_id, Attendance.day == target).all()
    }
    return AttendanceDayOut(
        class_id=cls.id,
        class_name=cls.name,
        day=target,
        rows=[
            AttendanceRow(student_id=s.id, full_name=f"{s.first_name} {s.last_name}", status=records.get(s.id))
            for s in students
        ],
    )


@router.post("/bulk")
def save_attendance(
    payload: AttendanceBulk,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    cls = ensure_class_access(db, user, payload.class_id)
    saved = 0
    for entry in payload.entries:
        existing = (
            db.query(Attendance)
            .filter(
                Attendance.student_id == entry.student_id,
                Attendance.class_id == payload.class_id,
                Attendance.day == payload.day,
            )
            .first()
        )
        if existing:
            existing.status = entry.status
        else:
            db.add(
                Attendance(
                    student_id=entry.student_id,
                    class_id=payload.class_id,
                    day=payload.day,
                    status=entry.status,
                )
            )
        saved += 1
    log_activity(db, user, "حضور و غیاب ثبت شد", f"{cls.name} • {payload.day.isoformat()}")
    db.commit()
    return {"saved": saved}


@router.get("/summary", response_model=list[AttendanceSummaryRow])
def attendance_summary(
    class_id: int,
    days: int = 30,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    ensure_class_access(db, user, class_id)
    cutoff = date.today() - timedelta(days=days)
    students = (
        db.query(Student)
        .filter(Student.class_id == class_id, Student.is_archived.is_(False))
        .order_by(Student.last_name, Student.first_name)
        .all()
    )
    rows = (
        db.query(Attendance.student_id, Attendance.status, func.count(Attendance.id))
        .filter(Attendance.class_id == class_id, Attendance.day >= cutoff)
        .group_by(Attendance.student_id, Attendance.status)
        .all()
    )
    stats: dict[int, dict[str, int]] = {}
    for student_id, status, total in rows:
        stats.setdefault(student_id, {})[status] = total
    result: list[AttendanceSummaryRow] = []
    for s in students:
        counts = stats.get(s.id, {})
        total = sum(counts.values())
        present = counts.get("present", 0)
        result.append(
            AttendanceSummaryRow(
                student_id=s.id,
                full_name=f"{s.first_name} {s.last_name}",
                present=present,
                absent=counts.get("absent", 0),
                late=counts.get("late", 0),
                rate=round((present / total) * 100, 1) if total else 0.0,
            )
        )
    return result


@router.get("/today")
def today_overview(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    today = date.today()
    rows = (
        db.query(Attendance.status, func.count(Attendance.id))
        .filter(Attendance.day == today)
        .group_by(Attendance.status)
        .all()
    )
    counts = {status: total for status, total in rows}
    return {"present": counts.get("present", 0), "absent": counts.get("absent", 0), "late": counts.get("late", 0)}
