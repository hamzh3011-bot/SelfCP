from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Grade, SchoolClass, Student, Subject, User
from ..schemas import GradeBulk, GradeOut, ReportCard
from ..security import require_roles
from .common import (
    build_report_card,
    can_view_student,
    ensure_subject_access,
    log_activity,
    teacher_for_user,
    teacher_subject_ids,
)

router = APIRouter(prefix="/grades", tags=["grades"])


@router.get("", response_model=list[GradeOut])
def list_grades(
    class_id: int | None = None,
    subject_id: int | None = None,
    student_id: int | None = None,
    term: str | None = None,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    query = db.query(Grade, Student, Subject, SchoolClass).join(Student, Student.id == Grade.student_id).join(
        Subject, Subject.id == Grade.subject_id
    ).outerjoin(SchoolClass, SchoolClass.id == Student.class_id)
    if user.role == "teacher":
        teacher = teacher_for_user(db, user)
        query = query.filter(Grade.subject_id.in_(teacher_subject_ids(db, teacher.id) if teacher else []))
    if class_id:
        query = query.filter(Student.class_id == class_id)
    if subject_id:
        query = query.filter(Grade.subject_id == subject_id)
    if student_id:
        query = query.filter(Grade.student_id == student_id)
    if term:
        query = query.filter(Grade.term == term)
    rows = query.order_by(Student.last_name, Subject.name, Grade.term).all()
    return [
        GradeOut(
            id=g.id,
            student_id=s.id,
            student_name=f"{s.first_name} {s.last_name}",
            subject_id=sub.id,
            subject_name=sub.name,
            class_id=s.class_id,
            class_name=c.name if c else "بدون کلاس",
            term=g.term,
            score=g.score,
        )
        for g, s, sub, c in rows
    ]


@router.post("/bulk")
def save_grades(
    payload: GradeBulk,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    subject = ensure_subject_access(db, user, payload.subject_id)
    saved = 0
    cleared = 0
    for entry in payload.entries:
        existing = (
            db.query(Grade)
            .filter(
                Grade.student_id == entry.student_id,
                Grade.subject_id == payload.subject_id,
                Grade.term == payload.term,
            )
            .first()
        )
        if entry.score is None:
            if existing:
                db.delete(existing)
                cleared += 1
            continue
        if existing:
            existing.score = round(entry.score, 2)
        else:
            db.add(
                Grade(
                    student_id=entry.student_id,
                    subject_id=payload.subject_id,
                    term=payload.term,
                    score=round(entry.score, 2),
                )
            )
        saved += 1
    log_activity(db, user, "نمرات ثبت شد", f"{subject.name} • {payload.term}")
    db.commit()
    return {"saved": saved, "cleared": cleared}


@router.delete("/{grade_id}")
def delete_grade(
    grade_id: int,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    grade = db.get(Grade, grade_id)
    if grade is None:
        raise HTTPException(status_code=404, detail="نمره یافت نشد.")
    ensure_subject_access(db, user, grade.subject_id)
    db.delete(grade)
    db.commit()
    return {"ok": True}


@router.get("/report/{student_id}", response_model=ReportCard)
def report_card(
    student_id: int,
    user: User = Depends(require_roles("admin", "teacher", "student", "parent")),
    db: Session = Depends(get_db),
):
    student = db.get(Student, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="دانش‌آموز یافت نشد.")
    if not can_view_student(db, user, student):
        raise HTTPException(status_code=403, detail="دسترسی به کارنامه این دانش‌آموز مجاز نیست.")
    return build_report_card(db, student)
