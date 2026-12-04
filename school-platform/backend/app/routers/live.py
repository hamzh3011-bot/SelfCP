import secrets
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import LiveSession, SchoolClass, Subject, Teacher, User
from ..schemas import LiveCreate, LiveOut
from ..security import get_current_user, require_roles
from .common import log_activity, student_for_user, teacher_class_ids, teacher_for_user

router = APIRouter(prefix="/live", tags=["live"])


def _status(session: LiveSession) -> str:
    now = datetime.now()
    end = session.starts_at + timedelta(minutes=session.duration_minutes)
    if now > end:
        return "پایان‌یافته"
    if session.starts_at <= now <= end:
        return "در حال برگزاری"
    return "برنامه‌ریزی‌شده"


def _rows(db: Session, sessions: list[LiveSession]) -> list[LiveOut]:
    classes = {c.id: c.name for c in db.query(SchoolClass).all()}
    subjects = {s.id: s.name for s in db.query(Subject).all()}
    teachers = {t.id: t.full_name for t in db.query(Teacher).all()}
    return [
        LiveOut(
            id=s.id,
            title=s.title,
            class_id=s.class_id,
            class_name=classes.get(s.class_id or 0, "همه کلاس‌ها"),
            subject_id=s.subject_id,
            subject_name=subjects.get(s.subject_id or 0, "—"),
            teacher_name=teachers.get(s.teacher_id or 0, "—"),
            starts_at=s.starts_at,
            duration_minutes=s.duration_minutes,
            status=_status(s),
            join_code=s.join_code,
        )
        for s in sessions
    ]


@router.get("", response_model=list[LiveOut])
def list_sessions(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    query = db.query(LiveSession)
    if user.role == "teacher":
        teacher = teacher_for_user(db, user)
        query = query.filter(LiveSession.teacher_id == (teacher.id if teacher else 0))
    elif user.role in ("student", "parent"):
        student = student_for_user(db, user)
        query = query.filter(LiveSession.class_id == (student.class_id if student else 0))
    return _rows(db, query.order_by(LiveSession.starts_at.desc()).all())


@router.post("", response_model=LiveOut, status_code=201)
def create_session(
    payload: LiveCreate,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    teacher = teacher_for_user(db, user)
    session = LiveSession(
        title=payload.title.strip(),
        class_id=payload.class_id,
        subject_id=payload.subject_id,
        teacher_id=teacher.id if teacher else None,
        starts_at=payload.starts_at,
        duration_minutes=payload.duration_minutes,
        join_code=secrets.token_hex(3).upper(),
    )
    db.add(session)
    log_activity(db, user, "کلاس آنلاین برنامه‌ریزی شد", session.title)
    db.commit()
    db.refresh(session)
    return _rows(db, [session])[0]


@router.delete("/{session_id}")
def delete_session(
    session_id: int,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    session = db.get(LiveSession, session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="جلسه یافت نشد.")
    if user.role == "teacher":
        teacher = teacher_for_user(db, user)
        if not teacher or session.teacher_id != teacher.id:
            raise HTTPException(status_code=403, detail="دسترسی به این جلسه مجاز نیست.")
    log_activity(db, user, "کلاس آنلاین لغو شد", session.title)
    db.delete(session)
    db.commit()
    return {"ok": True}
