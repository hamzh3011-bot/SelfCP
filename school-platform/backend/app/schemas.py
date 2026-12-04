from datetime import datetime

from pydantic import BaseModel, Field


class LoginRequest(BaseModel):
    username: str = Field(min_length=3, max_length=64)
    password: str = Field(min_length=4, max_length=128)


class UserOut(BaseModel):
    id: int
    username: str
    role: str
    full_name: str
    mobile: str

    class Config:
        from_attributes = True


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class StatItem(BaseModel):
    key: str
    value: float
    delta: float = 0


class GradeStat(BaseModel):
    grade: int
    label: str
    students: int
    average: float


class AttendanceStat(BaseModel):
    present: int
    absent: int
    late: int
    total: int


class TrendPoint(BaseModel):
    month: str
    average: float


class ActivityOut(BaseModel):
    id: int
    actor_name: str
    actor_role: str
    action: str
    target: str
    created_at: datetime

    class Config:
        from_attributes = True


class AnnouncementOut(BaseModel):
    id: int
    title: str
    body: str
    audience: str
    author: str
    pinned: bool
    created_at: datetime

    class Config:
        from_attributes = True


class TopStudent(BaseModel):
    name: str
    class_name: str
    average: float


class DashboardOut(BaseModel):
    school_name: str
    school_level: str
    academic_year: str
    student_count: int
    teacher_count: int
    class_count: int
    average_score: float
    attendance: AttendanceStat
    grade_stats: list[GradeStat]
    trend: list[TrendPoint]
    activities: list[ActivityOut]
    announcements: list[AnnouncementOut]
    top_students: list[TopStudent]
