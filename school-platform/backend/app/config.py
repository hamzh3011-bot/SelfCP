import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-placeholder-change-me")
ACCESS_TOKEN_TTL_HOURS = 12
DATABASE_URL = os.environ.get(
    "DATABASE_URL", f"sqlite:///{BASE_DIR / 'data' / 'school.db'}"
)

SCHOOL_NAME = "مدرسه حاجیه فاطمه شیرغلامی"
SCHOOL_LEVEL = "متوسطه اول"
ACADEMIC_YEAR = "۱۴۰۵–۱۴۰۶"
