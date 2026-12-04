import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import SCHOOL_LEVEL, SCHOOL_NAME
from .database import Base, SessionLocal, engine
from .routers import (
    announcements,
    assistant,
    assignments,
    attendance,
    auth,
    classes,
    dashboard,
    grades,
    live,
    messages,
    panels,
    resources,
    settings,
    sms,
    students,
    subjects,
    teachers,
    tuition,
)
from .seed import seed_if_empty
from .seed_extras import ensure_demo_links, seed_extras_if_empty


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_if_empty(db)
        seed_extras_if_empty(db)
        ensure_demo_links(db)
    finally:
        db.close()
    yield


app = FastAPI(title="Hajieh Fatemeh School Platform API", lifespan=lifespan)

origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
suffix = os.environ.get("BASE44_PUBLIC_HOST_SUFFIX")
if suffix:
    origins.append(f"https://3000-{suffix}")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

for module in (
    auth,
    dashboard,
    students,
    teachers,
    classes,
    subjects,
    grades,
    attendance,
    assignments,
    announcements,
    messages,
    tuition,
    sms,
    live,
    settings,
    resources,
    assistant,
    panels,
):
    app.include_router(module.router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok", "school": SCHOOL_NAME, "level": SCHOOL_LEVEL}
