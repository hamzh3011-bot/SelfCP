from datetime import date, datetime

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


# ------------------------------------------------------------------ students
class StudentBase(BaseModel):
    first_name: str = Field(min_length=1, max_length=64)
    last_name: str = Field(min_length=1, max_length=64)
    grade: int = Field(ge=7, le=9)
    class_id: int | None = None
    student_code: str | None = None
    father_name: str = ""
    father_phone: str = ""
    mother_name: str = ""
    mother_phone: str = ""


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    grade: int | None = Field(default=None, ge=7, le=9)
    class_id: int | None = None
    student_code: str | None = None
    father_name: str | None = None
    father_phone: str | None = None
    mother_name: str | None = None
    mother_phone: str | None = None
    is_archived: bool | None = None


class StudentOut(BaseModel):
    id: int
    student_code: str
    first_name: str
    last_name: str
    full_name: str
    grade: int
    class_id: int | None
    class_name: str
    father_name: str
    father_phone: str
    mother_name: str
    mother_phone: str
    average: float
    attendance_rate: float
    is_archived: bool


# ------------------------------------------------------------------ teachers
class TeacherBase(BaseModel):
    full_name: str = Field(min_length=1, max_length=120)
    specialty: str = ""
    phone: str = ""


class TeacherCreate(TeacherBase):
    pass


class TeacherUpdate(BaseModel):
    full_name: str | None = None
    specialty: str | None = None
    phone: str | None = None
    is_archived: bool | None = None


class TeacherOut(BaseModel):
    id: int
    full_name: str
    specialty: str
    phone: str
    subject_count: int
    class_count: int
    weekly_hours: int
    is_archived: bool


# ------------------------------------------------------------------ classes
class ClassCreate(BaseModel):
    name: str = Field(min_length=1, max_length=64)
    grade: int = Field(ge=7, le=9)
    capacity: int = Field(default=30, ge=1, le=60)
    academic_year: str = "۱۴۰۵–۱۴۰۶"
    homeroom_teacher_id: int | None = None


class ClassUpdate(BaseModel):
    name: str | None = None
    grade: int | None = None
    capacity: int | None = None
    academic_year: str | None = None
    homeroom_teacher_id: int | None = None
    is_archived: bool | None = None


class ClassOut(BaseModel):
    id: int
    name: str
    grade: int
    capacity: int
    academic_year: str
    homeroom_teacher_id: int | None
    homeroom_teacher_name: str
    student_count: int


# ------------------------------------------------------------------ subjects
class SubjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=64)
    grade: int = Field(ge=7, le=9)
    class_id: int | None = None
    teacher_id: int | None = None
    weekly_hours: int = Field(default=2, ge=1, le=8)


class SubjectUpdate(BaseModel):
    name: str | None = None
    grade: int | None = None
    class_id: int | None = None
    teacher_id: int | None = None
    weekly_hours: int | None = None


class SubjectOut(BaseModel):
    id: int
    name: str
    grade: int
    class_id: int | None
    class_name: str
    teacher_id: int | None
    teacher_name: str
    weekly_hours: int


# ------------------------------------------------------------------ grades
class GradeEntry(BaseModel):
    student_id: int
    score: float | None = Field(default=None, ge=0, le=20)


class GradeBulk(BaseModel):
    subject_id: int
    term: str = "نیمسال اول"
    entries: list[GradeEntry]


class GradeOut(BaseModel):
    id: int
    student_id: int
    student_name: str
    subject_id: int
    subject_name: str
    class_id: int | None
    class_name: str
    term: str
    score: float


class ReportRow(BaseModel):
    subject_id: int
    subject: str
    teacher: str
    first_term: float | None
    second_term: float | None
    final: float | None


class ReportCard(BaseModel):
    student_id: int
    student_name: str
    class_name: str
    grade: int
    student_code: str
    rows: list[ReportRow]
    average: float
    rank: int
    class_size: int


# ------------------------------------------------------------------ attendance
class AttendanceEntry(BaseModel):
    student_id: int
    status: str = Field(pattern="^(present|absent|late)$")


class AttendanceBulk(BaseModel):
    class_id: int
    day: date
    entries: list[AttendanceEntry]


class AttendanceRow(BaseModel):
    student_id: int
    full_name: str
    status: str | None


class AttendanceDayOut(BaseModel):
    class_id: int
    class_name: str
    day: date
    rows: list[AttendanceRow]


class AttendanceSummaryRow(BaseModel):
    student_id: int
    full_name: str
    present: int
    absent: int
    late: int
    rate: float


class AttendanceLogRow(BaseModel):
    day: date
    status: str


# ------------------------------------------------------------------ assignments
class AssignmentCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = ""
    kind: str = "تکلیف"
    subject_id: int
    class_id: int
    due_date: date
    max_score: float = Field(default=20, ge=1, le=100)


class AssignmentUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    kind: str | None = None
    due_date: date | None = None
    max_score: float | None = None


class AssignmentOut(BaseModel):
    id: int
    title: str
    description: str
    kind: str
    subject_id: int
    subject_name: str
    class_id: int
    class_name: str
    due_date: date
    max_score: float
    submitted_count: int
    total_students: int


class SubmissionRow(BaseModel):
    id: int
    student_id: int
    student_name: str
    status: str
    score: float | None
    note: str


class SubmissionUpdate(BaseModel):
    status: str | None = None
    score: float | None = Field(default=None, ge=0, le=100)
    note: str | None = None


# ------------------------------------------------------------------ announcements
class AnnouncementCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    body: str = Field(min_length=1)
    audience: str = "همه"
    pinned: bool = False


class AnnouncementUpdate(BaseModel):
    title: str | None = None
    body: str | None = None
    audience: str | None = None
    pinned: bool | None = None


# ------------------------------------------------------------------ messages
class MessageCreate(BaseModel):
    recipient_user_id: int
    body: str = Field(min_length=1, max_length=2000)


class MessageRow(BaseModel):
    id: int
    body: str
    created_at: datetime
    mine: bool


class ContactRow(BaseModel):
    user_id: int
    name: str
    role: str
    subtitle: str


class ThreadRow(BaseModel):
    user_id: int
    name: str
    role: str
    subtitle: str
    last_message: str
    last_at: datetime
    unread: int


class ThreadOut(BaseModel):
    contact: ContactRow
    messages: list[MessageRow]


# ------------------------------------------------------------------ tuition
class TuitionCreate(BaseModel):
    student_id: int
    title: str = "شهریه سال تحصیلی"
    amount: int = Field(ge=0)
    due_date: date


class TuitionOut(BaseModel):
    id: int
    student_id: int
    student_name: str
    class_name: str
    title: str
    amount: int
    paid_amount: int
    remaining: int
    due_date: date
    status: str
    paid_at: datetime | None
    method: str


# ------------------------------------------------------------------ sms
class SmsSend(BaseModel):
    event: str = "دستی"
    body: str = Field(min_length=1, max_length=500)
    class_id: int | None = None
    grade: int | None = None


class SmsLogOut(BaseModel):
    id: int
    recipient_name: str
    mobile: str
    body: str
    event: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class SmsResult(BaseModel):
    sent: int
    skipped: int


# ------------------------------------------------------------------ live
class LiveCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    class_id: int | None = None
    subject_id: int | None = None
    starts_at: datetime
    duration_minutes: int = Field(default=45, ge=10, le=180)


class LiveOut(BaseModel):
    id: int
    title: str
    class_id: int | None
    class_name: str
    subject_id: int | None
    subject_name: str
    teacher_name: str
    starts_at: datetime
    duration_minutes: int
    status: str
    join_code: str


# ------------------------------------------------------------------ resources
class ResourceCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    kind: str = "جزوه"
    subject_id: int | None = None
    class_id: int | None = None
    url: str = ""


class ResourceOut(BaseModel):
    id: int
    title: str
    kind: str
    subject_id: int | None
    subject_name: str
    class_id: int | None
    class_name: str
    teacher_name: str
    url: str
    created_at: datetime


# ------------------------------------------------------------------ assistant
class AssistantRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)


class AssistantReply(BaseModel):
    reply: str
    suggestions: list[str] = []
