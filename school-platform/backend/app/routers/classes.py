from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import SchoolClass, Student, Teacher, User
from ..schemas import ClassCreate, ClassOut, ClassUpdate, StudentOut
from ..security import require_roles
from .common import build_student_rows, log_activity, teacher_class_ids, teacher_for_user

router = APIRouter(prefix="/classes", tags=["classes"])


def _rows(db: Session, classes: list[SchoolClass]) -> list[ClassOut]:
    counts = dict(
        db.query(Student.class_id, func.count(Student.id))
        .filter(Student.is_archived.is_(False))
        .group_by(Student.class_id)
        .all()
    )
    teachers = {t.id: t.full_name for t in db.query(Teacher).all()}
    return [
        ClassOut(
            id=c.id,
            name=c.name,
            grade=c.grade,
            capacity=c.capacity,
            academic_year=c.academic_year,
            homeroom_teacher_id=c.homeroom_teacher_id,
            homeroom_teacher_name=teachers.get(c.homeroom_teacher_id or 0, "تعیین نشده"),
            student_count=counts.get(c.id, 0),
        )
        for c in classes
    ]


@router.get("", response_model=list[ClassOut])
def list_classes(
    grade: int | None = None,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    query = db.query(SchoolClass).filter(SchoolClass.is_archived.is_(False))
    if user.role == "teacher":
        teacher = teacher_for_user(db, user)
        query = query.filter(SchoolClass.id.in_(teacher_class_ids(db, teacher.id) if teacher else []))
    if grade:
        query = query.filter(SchoolClass.grade == grade)
    return _rows(db, query.order_by(SchoolClass.grade, SchoolClass.name).all())


@router.get("/{class_id}/students", response_model=list[StudentOut])
def class_students(
    class_id: int,
    _: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    students = (
        db.query(Student)
        .filter(Student.class_id == class_id, Student.is_archived.is_(False))
        .order_by(Student.last_name, Student.first_name)
        .all()
    )
    return build_student_rows(db, students)


@router.post("", response_model=ClassOut, status_code=201)
def create_class(
    payload: ClassCreate,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    if db.query(SchoolClass).filter(SchoolClass.name == payload.name.strip()).first():
        raise HTTPException(status_code=400, detail="کلاسی با این نام وجود دارد.")
    cls = SchoolClass(
        name=payload.name.strip(),
        grade=payload.grade,
        capacity=payload.capacity,
        academic_year=payload.academic_year,
        homeroom_teacher_id=payload.homeroom_teacher_id,
    )
    db.add(cls)
    log_activity(db, user, "کلاس جدید ایجاد شد", cls.name)
    db.commit()
    db.refresh(cls)
    return _rows(db, [cls])[0]


@router.patch("/{class_id}", response_model=ClassOut)
def update_class(
    class_id: int,
    payload: ClassUpdate,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    cls = db.get(SchoolClass, class_id)
    if cls is None:
        raise HTTPException(status_code=404, detail="کلاس یافت نشد.")
    for key, value in payload.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(cls, key, value)
    log_activity(db, user, "اطلاعات کلاس ویرایش شد", cls.name)
    db.commit()
    db.refresh(cls)
    return _rows(db, [cls])[0]


@router.delete("/{class_id}")
def archive_class(
    class_id: int,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    cls = db.get(SchoolClass, class_id)
    if cls is None:
        raise HTTPException(status_code=404, detail="کلاس یافت نشد.")
    cls.is_archived = True
    log_activity(db, user, "کلاس بایگانی شد", cls.name)
    db.commit()
    return {"ok": True}
