from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Subject, Teacher, User
from ..schemas import TeacherCreate, TeacherOut, TeacherUpdate
from ..security import require_roles
from .common import log_activity, search_filter

router = APIRouter(prefix="/teachers", tags=["teachers"])


def _rows(db: Session, teachers: list[Teacher]) -> list[TeacherOut]:
    rows: list[TeacherOut] = []
    for teacher in teachers:
        subjects = db.query(Subject).filter(Subject.teacher_id == teacher.id).all()
        rows.append(
            TeacherOut(
                id=teacher.id,
                full_name=teacher.full_name,
                specialty=teacher.specialty,
                phone=teacher.phone,
                subject_count=len(subjects),
                class_count=len({s.class_id for s in subjects if s.class_id}),
                weekly_hours=sum(s.weekly_hours for s in subjects),
                is_archived=teacher.is_archived,
            )
        )
    return rows


@router.get("", response_model=list[TeacherOut])
def list_teachers(
    search: str = "",
    include_archived: bool = False,
    _: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    query = db.query(Teacher)
    if not include_archived:
        query = query.filter(Teacher.is_archived.is_(False))
    if search.strip():
        query = search_filter(query, search, [Teacher.full_name, Teacher.specialty, Teacher.phone])
    return _rows(db, query.order_by(Teacher.full_name).all())


@router.post("", response_model=TeacherOut, status_code=201)
def create_teacher(
    payload: TeacherCreate,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    teacher = Teacher(full_name=payload.full_name.strip(), specialty=payload.specialty, phone=payload.phone)
    db.add(teacher)
    log_activity(db, user, "معلم جدید به کادر اضافه شد", teacher.full_name)
    db.commit()
    db.refresh(teacher)
    return _rows(db, [teacher])[0]


@router.patch("/{teacher_id}", response_model=TeacherOut)
def update_teacher(
    teacher_id: int,
    payload: TeacherUpdate,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    teacher = db.get(Teacher, teacher_id)
    if teacher is None:
        raise HTTPException(status_code=404, detail="معلم یافت نشد.")
    for key, value in payload.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(teacher, key, value)
    log_activity(db, user, "اطلاعات معلم ویرایش شد", teacher.full_name)
    db.commit()
    db.refresh(teacher)
    return _rows(db, [teacher])[0]


@router.delete("/{teacher_id}")
def archive_teacher(
    teacher_id: int,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    teacher = db.get(Teacher, teacher_id)
    if teacher is None:
        raise HTTPException(status_code=404, detail="معلم یافت نشد.")
    teacher.is_archived = True
    log_activity(db, user, "پرونده معلم بایگانی شد", teacher.full_name)
    db.commit()
    return {"ok": True}
