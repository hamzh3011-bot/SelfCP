import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import SCHOOL_LEVEL, SCHOOL_NAME
from .database import Base, SessionLocal, engine
from .routers import auth, dashboard
from .seed import seed_if_empty


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_if_empty(db)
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

app.include_router(auth.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok", "school": SCHOOL_NAME, "level": SCHOOL_LEVEL}
