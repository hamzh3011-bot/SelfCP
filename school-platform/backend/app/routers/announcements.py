from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Announcement, User
from ..schemas import AnnouncementCreate, AnnouncementOut, AnnouncementUpdate
from ..security import get_current_user, require_roles
from .common import log_activity

router = APIRouter(prefix="/announcements", tags=["announcements"])

AUDIENCE_BY_ROLE = {
    "teacher": ["همه", "معلمان"],
    "student": ["همه", "دانش‌آموزان"],
    "parent": ["همه", "والدین"],
}


@router.get("", response_model=list[AnnouncementOut])
def list_announcements(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Announcement)
    if user.role != "admin":
        query = query.filter(or_(*[Announcement.audience == item for item in AUDIENCE_BY_ROLE.get(user.role, ["همه"])]))
    items = query.order_by(Announcement.pinned.desc(), Announcement.created_at.desc()).all()
    return [AnnouncementOut.model_validate(a) for a in items]


@router.post("", response_model=AnnouncementOut, status_code=201)
def create_announcement(
    payload: AnnouncementCreate,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    item = Announcement(
        title=payload.title.strip(),
        body=payload.body.strip(),
        audience=payload.audience,
        author=user.full_name,
        pinned=payload.pinned,
    )
    db.add(item)
    log_activity(db, user, "اطلاعیه منتشر شد", item.title)
    db.commit()
    db.refresh(item)
    return AnnouncementOut.model_validate(item)


@router.patch("/{announcement_id}", response_model=AnnouncementOut)
def update_announcement(
    announcement_id: int,
    payload: AnnouncementUpdate,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    item = db.get(Announcement, announcement_id)
    if item is None:
        raise HTTPException(status_code=404, detail="اطلاعیه یافت نشد.")
    for key, value in payload.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(item, key, value)
    log_activity(db, user, "اطلاعیه ویرایش شد", item.title)
    db.commit()
    db.refresh(item)
    return AnnouncementOut.model_validate(item)


@router.delete("/{announcement_id}")
def delete_announcement(
    announcement_id: int,
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    item = db.get(Announcement, announcement_id)
    if item is None:
        raise HTTPException(status_code=404, detail="اطلاعیه یافت نشد.")
    log_activity(db, user, "اطلاعیه حذف شد", item.title)
    db.delete(item)
    db.commit()
    return {"ok": True}
