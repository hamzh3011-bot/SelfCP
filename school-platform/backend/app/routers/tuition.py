from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import SchoolClass, Student, Tuition, User
from ..schemas import TuitionCreate, TuitionOut
from ..security import require_roles
from .common import log_activity, search_filter

router = APIRouter(prefix="/tuition", tags=["tuition"])


def _rows(db: Session, items: list[Tuition]) -> list[TuitionOut]:
    students = {s.id: s for s in db.query(Student).all()}
    classes = {c.id: c.name for c in db.query(SchoolClass).all()}
    rows: list[TuitionOut] = []
    for item in items:
        student = students.get(item.student_id)
        remaining = max(item.amount - item.paid_amount, 0)
        if remaining == 0:
            status = "پرداخت شده"
        elif item.paid_amount > 0:
            status = "پرداخت جزئی"
        elif item.due_date < datetime.utcnow().date():
            status = "معوق"
        else:
            status = "در انتظار پرداخت"
        rows.append(
            TuitionOut(
                id=item.id,
                student_id=item.student_id,
                student_name=f"{student.first_name} {student.last_name}" if student else "—",
                class_name=classes.get(student.class_id or 0, "—") if student else "—",
                title=item.title,
                amount=item.amount,
                paid_amount=item.paid_amount,
                remaining=remaining,
                due_date=item.due_date,
                status=status,
                paid_at=item.paid_at,
                method=item.method,
            )
        )
    return rows


@router.get("", response_model=list[TuitionOut])
def list_tuition(
    search: str = "",
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Tuition).join(Student, Student.id == Tuition.student_id)
    if search.strip():
        query = search_filter(query, search, [Student.first_name, Student.last_name, Student.student_code])
    return _rows(db, query.order_by(Tuition.due_date.desc()).all())


@router.post("", response_model=TuitionOut, status_code=201)
def create_tuition(
    payload: TuitionCreate,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    student = db.get(Student, payload.student_id)
    if student is None:
        raise HTTPException(status_code=404, detail="دانش‌آموز یافت نشد.")
    item = Tuition(
        student_id=payload.student_id,
        title=payload.title,
        amount=payload.amount,
        due_date=payload.due_date,
    )
    db.add(item)
    log_activity(db, user, "صورتحساب شهریه صادر شد", f"{student.first_name} {student.last_name}")
    db.commit()
    db.refresh(item)
    return _rows(db, [item])[0]


@router.post("/{tuition_id}/pay", response_model=TuitionOut)
def pay_tuition(
    tuition_id: int,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    item = db.get(Tuition, tuition_id)
    if item is None:
        raise HTTPException(status_code=404, detail="صورتحساب یافت نشد.")
    item.paid_amount = item.amount
    item.paid_at = datetime.utcnow()
    item.method = "ثبت دستی مدیر"
    log_activity(db, user, "پرداخت شهریه ثبت شد", item.title)
    db.commit()
    db.refresh(item)
    return _rows(db, [item])[0]
