from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import SchoolClass, SmsLog, Student, User
from ..schemas import SmsLogOut, SmsResult, SmsSend
from ..security import require_roles
from .common import log_activity

router = APIRouter(prefix="/sms", tags=["sms"])


@router.get("/logs", response_model=list[SmsLogOut])
def logs(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    return [SmsLogOut.model_validate(item) for item in db.query(SmsLog).order_by(SmsLog.created_at.desc()).limit(120).all()]


@router.post("/send", response_model=SmsResult)
def send_sms(
    payload: SmsSend,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    query = db.query(Student).filter(Student.is_archived.is_(False))
    if payload.class_id:
        query = query.filter(Student.class_id == payload.class_id)
    if payload.grade:
        query = query.filter(Student.grade == payload.grade)
    students = query.all()
    classes = {c.id: c.name for c in db.query(SchoolClass).all()}
    sent = 0
    skipped = 0
    seen: set[str] = set()
    for student in students:
        numbers = [n for n in (student.father_phone, student.mother_phone) if n]
        if not numbers:
            skipped += 1
            continue
        body = (
            payload.body.replace("{name}", f"{student.first_name} {student.last_name}")
            .replace("{class}", classes.get(student.class_id or 0, ""))
            .replace("{parent}", student.father_name or student.mother_name or "والد گرامی")
        )
        for number in numbers:
            if number in seen:
                continue
            seen.add(number)
            db.add(
                SmsLog(
                    recipient_name=student.father_name or student.mother_name,
                    mobile=number,
                    body=body,
                    event=payload.event,
                    status="ارسال شد",
                )
            )
            sent += 1
    log_activity(db, user, "پیامک گروهی ارسال شد", payload.event)
    db.commit()
    return SmsResult(sent=sent, skipped=skipped)
