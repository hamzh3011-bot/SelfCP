from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Setting, User
from ..security import require_roles
from .common import log_activity

router = APIRouter(prefix="/settings", tags=["settings"])

DEFAULTS = {
    "school_name": "مدرسه حاجیه فاطمه شیرغلامی",
    "school_level": "متوسطه اول",
    "academic_year": "۱۴۰۵–۱۴۰۶",
    "principal_name": "زهرا موسوی",
    "phone": "۰۲۱-۵۵۴۴۳۳۲۲",
    "address": "تهران، خیابان شهید بهشتی، کوچه دانش، پلاک ۱۲",
    "sms_signature": "مدرسه حاجیه فاطمه شیرغلامی",
    "attendance_threshold": "۹۰",
}


@router.get("")
def get_settings(
    _: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    values = dict(DEFAULTS)
    for item in db.query(Setting).all():
        values[item.key] = item.value
    return values


@router.put("")
def update_settings(
    payload: dict[str, str],
    user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    for key, value in payload.items():
        if key not in DEFAULTS:
            continue
        item = db.get(Setting, key)
        if item is None:
            db.add(Setting(key=key, value=str(value)))
        else:
            item.value = str(value)
    log_activity(db, user, "تنظیمات سامانه به‌روزرسانی شد")
    db.commit()
    return get_settings(user, db)
