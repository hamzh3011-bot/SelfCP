from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import SchoolClass, Student, User
from ..schemas import StudentCreate, StudentOut, StudentUpdate
from ..security import require_roles
from .common import build_student_rows, log_activity, search_filter

router = APIRouter(prefix="/students", tags=["students"])


@router.get("", response_model=list[StudentOut])
def list_students(
    search: str = "",
    grade: int | None = None,
    class_id: int | None = None,
    include_archived: bool = False,
    _: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    query = db.query(Student)
    if not include_archived:
        query = query.filter(Student.is_archived.is_(False))
    if grade:
        query = query.filter(Student.grade == grade)
    if class_id:
        query = query.filter(Student.class_id == class_id)
    if search.strip():
        query = search_filter(
            query,
            search,
            [Student.first_name, Student.last_name, Student.student_code, Student.father_phone, Student.mother_phone],
        )
    students = query.order_by(Student.grade, Student.last_name, Student.first_name).all()
    return build_student_rows(db, students)


def _next_code(db: Session) -> str:
    last = db.query(Student).order_by(Student.id.desc()).first()
    base = 1400000 + (last.id if last else 0) + 1
    return str(base)


@router.post("", response_model=StudentOut, status_code=201)
def create_student(
    payload: StudentCreate,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    code = (payload.student_code or "").strip() or _next_code(db)
    if db.query(Student).filter(Student.student_code == code).first():
        raise HTTPException(status_code=400, detail="کد دانش‌آموزی تکراری است.")
    cls = db.get(SchoolClass, payload.class_id) if payload.class_id else None
    student = Student(
        student_code=code,
        first_name=payload.first_name.strip(),
        last_name=payload.last_name.strip(),
        grade=cls.grade if cls else payload.grade,
        class_id=payload.class_id,
        father_name=payload.father_name,
        father_phone=payload.father_phone,
        mother_name=payload.mother_name,
        mother_phone=payload.mother_phone,
    )
    db.add(student)
    log_activity(db, user, "دانش‌آموز جدید ثبت‌نام کرد", f"{student.first_name} {student.last_name}")
    db.commit()
    db.refresh(student)
    return build_student_rows(db, [student])[0]


@router.patch("/{student_id}", response_model=StudentOut)
def update_student(
    student_id: int,
    payload: StudentUpdate,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    student = db.get(Student, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="دانش‌آموز یافت نشد.")
    data = payload.model_dump(exclude_unset=True)
    if "student_code" in data and data["student_code"]:
        duplicate = db.query(Student).filter(Student.student_code == data["student_code"], Student.id != student_id).first()
        if duplicate:
            raise HTTPException(status_code=400, detail="کد دانش‌آموزی تکراری است.")
    if "class_id" in data and data["class_id"]:
        cls = db.get(SchoolClass, data["class_id"])
        if cls:
            data["grade"] = cls.grade
    for key, value in data.items():
        if value is not None:
            setattr(student, key, value)
    log_activity(db, user, "پرونده دانش‌آموز ویرایش شد", f"{student.first_name} {student.last_name}")
    db.commit()
    db.refresh(student)
    return build_student_rows(db, [student])[0]


@router.delete("/{student_id}")
def archive_student(
    student_id: int,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    student = db.get(Student, student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="دانش‌آموز یافت نشد.")
    student.is_archived = True
    log_activity(db, user, "پرونده دانش‌آموز بایگانی شد", f"{student.first_name} {student.last_name}")
    db.commit()
    return {"ok": True}
