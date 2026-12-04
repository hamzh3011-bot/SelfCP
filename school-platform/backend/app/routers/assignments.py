from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Assignment, SchoolClass, Student, Submission, Subject, User
from ..schemas import AssignmentCreate, AssignmentOut, AssignmentUpdate, SubmissionRow, SubmissionUpdate
from ..security import require_roles
from .common import ensure_subject_access, log_activity, teacher_for_user, teacher_subject_ids

router = APIRouter(prefix="/assignments", tags=["assignments"])


def _rows(db: Session, assignments: list[Assignment]) -> list[AssignmentOut]:
    if not assignments:
        return []
    ids = [a.id for a in assignments]
    submitted = dict(
        db.query(Submission.assignment_id, func.count(Submission.id))
        .filter(Submission.assignment_id.in_(ids), Submission.status != "در انتظار")
        .group_by(Submission.assignment_id)
        .all()
    )
    class_sizes = dict(
        db.query(Student.class_id, func.count(Student.id))
        .filter(Student.is_archived.is_(False))
        .group_by(Student.class_id)
        .all()
    )
    subjects = {s.id: s.name for s in db.query(Subject).all()}
    classes = {c.id: c.name for c in db.query(SchoolClass).all()}
    return [
        AssignmentOut(
            id=a.id,
            title=a.title,
            description=a.description,
            kind=a.kind,
            subject_id=a.subject_id,
            subject_name=subjects.get(a.subject_id, "—"),
            class_id=a.class_id,
            class_name=classes.get(a.class_id, "—"),
            due_date=a.due_date,
            max_score=a.max_score,
            submitted_count=submitted.get(a.id, 0),
            total_students=class_sizes.get(a.class_id, 0),
        )
        for a in assignments
    ]


@router.get("", response_model=list[AssignmentOut])
def list_assignments(
    class_id: int | None = None,
    subject_id: int | None = None,
    kind: str | None = None,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    query = db.query(Assignment)
    if user.role == "teacher":
        teacher = teacher_for_user(db, user)
        query = query.filter(Assignment.subject_id.in_(teacher_subject_ids(db, teacher.id) if teacher else []))
    if class_id:
        query = query.filter(Assignment.class_id == class_id)
    if subject_id:
        query = query.filter(Assignment.subject_id == subject_id)
    if kind:
        query = query.filter(Assignment.kind == kind)
    return _rows(db, query.order_by(Assignment.due_date.desc()).all())


@router.post("", response_model=AssignmentOut, status_code=201)
def create_assignment(
    payload: AssignmentCreate,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    subject = ensure_subject_access(db, user, payload.subject_id)
    class_id = subject.class_id or payload.class_id
    teacher = teacher_for_user(db, user)
    assignment = Assignment(
        title=payload.title.strip(),
        description=payload.description,
        kind=payload.kind,
        subject_id=subject.id,
        class_id=class_id,
        teacher_id=teacher.id if teacher else subject.teacher_id,
        due_date=payload.due_date,
        max_score=payload.max_score,
    )
    db.add(assignment)
    log_activity(db, user, "تکلیف یا آزمون جدید ثبت شد", assignment.title)
    db.commit()
    db.refresh(assignment)
    return _rows(db, [assignment])[0]


@router.patch("/{assignment_id}", response_model=AssignmentOut)
def update_assignment(
    assignment_id: int,
    payload: AssignmentUpdate,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    assignment = db.get(Assignment, assignment_id)
    if assignment is None:
        raise HTTPException(status_code=404, detail="تکلیف یافت نشد.")
    ensure_subject_access(db, user, assignment.subject_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(assignment, key, value)
    log_activity(db, user, "تکلیف ویرایش شد", assignment.title)
    db.commit()
    db.refresh(assignment)
    return _rows(db, [assignment])[0]


@router.delete("/{assignment_id}")
def delete_assignment(
    assignment_id: int,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    assignment = db.get(Assignment, assignment_id)
    if assignment is None:
        raise HTTPException(status_code=404, detail="تکلیف یافت نشد.")
    ensure_subject_access(db, user, assignment.subject_id)
    db.query(Submission).filter(Submission.assignment_id == assignment_id).delete()
    log_activity(db, user, "تکلیف حذف شد", assignment.title)
    db.delete(assignment)
    db.commit()
    return {"ok": True}


@router.get("/{assignment_id}/submissions", response_model=list[SubmissionRow])
def submissions(
    assignment_id: int,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    assignment = db.get(Assignment, assignment_id)
    if assignment is None:
        raise HTTPException(status_code=404, detail="تکلیف یافت نشد.")
    ensure_subject_access(db, user, assignment.subject_id)
    students = (
        db.query(Student)
        .filter(Student.class_id == assignment.class_id, Student.is_archived.is_(False))
        .order_by(Student.last_name, Student.first_name)
        .all()
    )
    existing = {s.student_id: s for s in db.query(Submission).filter(Submission.assignment_id == assignment_id).all()}
    rows: list[SubmissionRow] = []
    for student in students:
        record = existing.get(student.id)
        rows.append(
            SubmissionRow(
                id=record.id if record else 0,
                student_id=student.id,
                student_name=f"{student.first_name} {student.last_name}",
                status=record.status if record else "در انتظار",
                score=record.score if record else None,
                note=record.note if record else "",
            )
        )
    return rows


@router.patch("/submissions/{submission_id}", response_model=SubmissionRow)
def update_submission(
    submission_id: int,
    payload: SubmissionUpdate,
    user: User = Depends(require_roles("admin", "teacher")),
    db: Session = Depends(get_db),
):
    record = db.get(Submission, submission_id)
    if record is None:
        raise HTTPException(status_code=404, detail="پاسخ دانش‌آموز یافت نشد.")
    assignment = db.get(Assignment, record.assignment_id)
    ensure_subject_access(db, user, assignment.subject_id)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(record, key, value)
    student = db.get(Student, record.student_id)
    db.commit()
    return SubmissionRow(
        id=record.id,
        student_id=record.student_id,
        student_name=f"{student.first_name} {student.last_name}",
        status=record.status,
        score=record.score,
        note=record.note,
    )


@router.post("/{assignment_id}/submit")
def submit_assignment(
    assignment_id: int,
    user: User = Depends(require_roles("student")),
    db: Session = Depends(get_db),
):
    assignment = db.get(Assignment, assignment_id)
    if assignment is None:
        raise HTTPException(status_code=404, detail="تکلیف یافت نشد.")
    student = db.query(Student).filter(Student.user_id == user.id).first()
    if student is None or student.class_id != assignment.class_id:
        raise HTTPException(status_code=403, detail="این تکلیف برای شما تعریف نشده است.")
    record = (
        db.query(Submission)
        .filter(Submission.assignment_id == assignment_id, Submission.student_id == student.id)
        .first()
    )
    if record is None:
        record = Submission(assignment_id=assignment_id, student_id=student.id)
        db.add(record)
    record.status = "انجام شد"
    record.submitted_at = datetime.utcnow()
    db.commit()
    return {"ok": True, "status": record.status}
