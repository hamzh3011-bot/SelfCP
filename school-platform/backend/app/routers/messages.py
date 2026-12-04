from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Message, SchoolClass, Student, Subject, Teacher, User
from ..schemas import ContactRow, MessageCreate, MessageRow, ThreadOut, ThreadRow
from ..security import get_current_user
from .common import student_for_user, teacher_class_ids, teacher_for_user

router = APIRouter(prefix="/messages", tags=["messages"])

ROLE_LABELS = {"admin": "مدیر مدرسه", "teacher": "معلم", "student": "دانش‌آموز", "parent": "والدین"}


def _contacts(db: Session, user: User) -> list[ContactRow]:
    users: dict[int, ContactRow] = {}
    if user.role == "admin":
        for item in db.query(User).filter(User.id != user.id).all():
            users[item.id] = ContactRow(
                user_id=item.id, name=item.full_name, role=item.role, subtitle=ROLE_LABELS.get(item.role, item.role)
            )
        return list(users.values())

    if user.role == "teacher":
        teacher = teacher_for_user(db, user)
        class_ids = teacher_class_ids(db, teacher.id) if teacher else []
        students = (
            db.query(Student)
            .filter(Student.class_id.in_(class_ids), Student.is_archived.is_(False))
            .all()
        )
        classes = {c.id: c.name for c in db.query(SchoolClass).all()}
        linked = {s.user_id for s in students if s.user_id} | {s.parent_user_id for s in students if s.parent_user_id}
        for item in db.query(User).filter(User.id.in_(linked)).all():
            subtitle = ROLE_LABELS.get(item.role, item.role)
            student = next((s for s in students if item.id in (s.user_id, s.parent_user_id)), None)
            if student:
                subtitle = f"{subtitle} • {classes.get(student.class_id or 0, '')}".strip(" •")
            users[item.id] = ContactRow(user_id=item.id, name=item.full_name, role=item.role, subtitle=subtitle)
        return list(users.values())

    student = student_for_user(db, user)
    if student is None:
        return []
    subjects = db.query(Subject).filter(Subject.class_id == student.class_id).all()
    teacher_ids = {s.teacher_id for s in subjects if s.teacher_id}
    teachers = db.query(Teacher).filter(Teacher.id.in_(teacher_ids)).all()
    user_ids = [t.user_id for t in teachers if t.user_id]
    for item in db.query(User).filter(or_(User.id.in_(user_ids), User.role == "admin")).all():
        if item.id == user.id:
            continue
        users[item.id] = ContactRow(
            user_id=item.id, name=item.full_name, role=item.role, subtitle=ROLE_LABELS.get(item.role, item.role)
        )
    return list(users.values())


@router.get("/contacts", response_model=list[ContactRow])
def contacts(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _contacts(db, user)


@router.get("/threads", response_model=list[ThreadRow])
def threads(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    messages = (
        db.query(Message)
        .filter(or_(Message.sender_user_id == user.id, Message.recipient_user_id == user.id))
        .order_by(Message.created_at.desc())
        .all()
    )
    known = {c.user_id: c for c in _contacts(db, user)}
    grouped: dict[int, list[Message]] = {}
    for message in messages:
        other = message.recipient_user_id if message.sender_user_id == user.id else message.sender_user_id
        grouped.setdefault(other, []).append(message)
    result: list[ThreadRow] = []
    for other_id, items in grouped.items():
        latest = items[0]
        contact = known.get(other_id)
        if contact is None:
            person = db.get(User, other_id)
            if person is None:
                continue
            contact = ContactRow(
                user_id=person.id, name=person.full_name, role=person.role, subtitle=ROLE_LABELS.get(person.role, person.role)
            )
        unread = sum(1 for m in items if m.recipient_user_id == user.id and not m.is_read)
        result.append(
            ThreadRow(
                user_id=contact.user_id,
                name=contact.name,
                role=contact.role,
                subtitle=contact.subtitle,
                last_message=latest.body,
                last_at=latest.created_at,
                unread=unread,
            )
        )
    result.sort(key=lambda row: row.last_at, reverse=True)
    return result


@router.get("/threads/{other_id}", response_model=ThreadOut)
def thread(other_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    other = db.get(User, other_id)
    if other is None:
        raise HTTPException(status_code=404, detail="کاربر یافت نشد.")
    items = (
        db.query(Message)
        .filter(
            or_(
                and_(Message.sender_user_id == user.id, Message.recipient_user_id == other_id),
                and_(Message.sender_user_id == other_id, Message.recipient_user_id == user.id),
            )
        )
        .order_by(Message.created_at)
        .all()
    )
    for message in items:
        if message.recipient_user_id == user.id and not message.is_read:
            message.is_read = True
    db.commit()
    contact = next((c for c in _contacts(db, user) if c.user_id == other_id), None)
    if contact is None:
        contact = ContactRow(
            user_id=other.id, name=other.full_name, role=other.role, subtitle=ROLE_LABELS.get(other.role, other.role)
        )
    return ThreadOut(
        contact=contact,
        messages=[
            MessageRow(id=m.id, body=m.body, created_at=m.created_at, mine=m.sender_user_id == user.id) for m in items
        ],
    )


@router.post("/threads/{other_id}", response_model=MessageRow, status_code=201)
def send_message(
    other_id: int,
    payload: MessageCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if other_id == user.id:
        raise HTTPException(status_code=400, detail="ارسال پیام به خودتان ممکن نیست.")
    other = db.get(User, other_id)
    if other is None:
        raise HTTPException(status_code=404, detail="کاربر یافت نشد.")
    message = Message(sender_user_id=user.id, recipient_user_id=other_id, body=payload.body.strip())
    db.add(message)
    db.commit()
    db.refresh(message)
    return MessageRow(id=message.id, body=message.body, created_at=message.created_at, mine=True)
