from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Resource, SchoolClass, Student, Subject, Teacher, User
from ..schemas import ResourceCreate, ResourceOut
from ..security import get_current_user, require_roles
from .common import ensure_subject_access, log_activity, student_for_user, teacher_for_user

router = APIRouter(prefix="/resources", tags=["resources"])


def _rows(db: Session, items: list[Resource]) -> list[ResourceOut]:
    subjects = {s.id: s.name for s in db.query(Subject).all()}
    classes = {c.id: c.name for c in db.query(SchoolClass).all()}
    teachers = {t.id: t.full_name for t in db.query(Teacher).all()}
    return [
        ResourceOut(
            id=item.id,
            title=item.title,
            kind=item.kind,
            subject_id=item.subject_id,
            subject_name=subjects.get(item.subject_id or 0, "عمومی"),
            class_id=item.class_id,
            class_name=classes.get(item.class_id or 0, "همه کلاس‌ها"),
            teacher_name=teachers.get(item.teacher_id or 0, "مدیریت مدرسه"),
            url=item.url,
            created_at=item.created_at,
        )
        for item in items
    ]


@router.get("", response_model=list[ResourceOut])
def list_resources(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(Resource)
    if user.role in ("student", "parent"):
        student = student_for_user(db, user)
        query = query.filter(Resource.class_id == (student.class_id if student else 0))
    elif user.role == "teacher":
        teacher = teacher_for_user(db, user)
        query = query.filter(Resource.teacher_id == (teacher.id if teacher else 0))
    return _rows(db, query.order_by(Resource.created_at.desc()).all())


@router.post("", response_model=ResourceOut, status_code=201)
def create_resource(
    payload: ResourceCreate,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    if payload.subject_id:
        subject = ensure_subject_access(db, user, payload.subject_id)
        class_id = subject.class_id
    else:
        subject = None
        class_id = payload.class_id
    teacher = teacher_for_user(db, user)
    item = Resource(
        title=payload.title.strip(),
        kind=payload.kind,
        subject_id=payload.subject_id,
        class_id=class_id,
        teacher_id=teacher.id if teacher else None,
        url=payload.url,
    )
    db.add(item)
    log_activity(db, user, "منبع آموزشی منتشر شد", item.title)
    db.commit()
    db.refresh(item)
    return _rows(db, [item])[0]
