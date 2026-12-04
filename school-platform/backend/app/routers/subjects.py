from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import SchoolClass, Subject, Teacher, User
from ..schemas import SubjectCreate, SubjectOut, SubjectUpdate
from ..security import require_roles
from .common import log_activity, teacher_for_user

router = APIRouter(prefix="/subjects", tags=["subjects"])


def _rows(db: Session, subjects: list[Subject]) -> list[SubjectOut]:
    classes = {c.id: c.name for c in db.query(SchoolClass).all()}
    teachers = {t.id: t.full_name for t in db.query(Teacher).all()}
    return [
        SubjectOut(
            id=s.id,
            name=s.name,
            grade=s.grade,
            class_id=s.class_id,
            class_name=classes.get(s.class_id or 0, "همه کلاس‌ها"),
            teacher_id=s.teacher_id,
            teacher_name=teachers.get(s.teacher_id or 0, "تعیین نشده"),
            weekly_hours=s.weekly_hours,
        )
        for s in subjects
    ]


@router.get("", response_model=list[SubjectOut])
def list_subjects(
    grade: int | None = None,
    class_id: int | None = None,
    teacher_id: int | None = None,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    query = db.query(Subject)
    if user.role == "teacher":
        teacher = teacher_for_user(db, user)
        query = query.filter(Subject.teacher_id == (teacher.id if teacher else 0))
    if grade:
        query = query.filter(Subject.grade == grade)
    if class_id:
        query = query.filter(Subject.class_id == class_id)
    if teacher_id:
        query = query.filter(Subject.teacher_id == teacher_id)
    return _rows(db, query.order_by(Subject.grade, Subject.class_id, Subject.name).all())


@router.post("", response_model=SubjectOut, status_code=201)
def create_subject(
    payload: SubjectCreate,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    cls = db.get(SchoolClass, payload.class_id) if payload.class_id else None
    subject = Subject(
        name=payload.name.strip(),
        grade=cls.grade if cls else payload.grade,
        class_id=payload.class_id,
        teacher_id=payload.teacher_id,
        weekly_hours=payload.weekly_hours,
    )
    db.add(subject)
    log_activity(db, user, "درس جدید تعریف شد", subject.name)
    db.commit()
    db.refresh(subject)
    return _rows(db, [subject])[0]


@router.patch("/{subject_id}", response_model=SubjectOut)
def update_subject(
    subject_id: int,
    payload: SubjectUpdate,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    subject = db.get(Subject, subject_id)
    if subject is None:
        raise HTTPException(status_code=404, detail="درس یافت نشد.")
    data = payload.model_dump(exclude_unset=True)
    if data.get("class_id"):
        cls = db.get(SchoolClass, data["class_id"])
        if cls:
            data["grade"] = cls.grade
    for key, value in data.items():
        if value is not None:
            setattr(subject, key, value)
    log_activity(db, user, "اطلاعات درس ویرایش شد", subject.name)
    db.commit()
    db.refresh(subject)
    return _rows(db, [subject])[0]


@router.delete("/{subject_id}")
def delete_subject(
    subject_id: int,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    subject = db.get(Subject, subject_id)
    if subject is None:
        raise HTTPException(status_code=404, detail="درس یافت نشد.")
    log_activity(db, user, "درس حذف شد", subject.name)
    db.delete(subject)
    db.commit()
    return {"ok": True}
