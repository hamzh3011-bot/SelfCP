import re

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Assignment, Attendance, Grade, SchoolClass, Student, Subject, Teacher, Tuition, User
from ..schemas import AssistantReply, AssistantRequest
from ..security import get_current_user
from .common import attendance_stats, build_report_card, student_for_user, teacher_for_user

router = APIRouter(prefix="/assistant", tags=["assistant"])

FA_TABLE = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")


def fa(text: str) -> str:
    text = re.sub(r"(?<=\d)\.(?=\d)", "٫", text)
    return text.translate(FA_TABLE)

GENERAL_SUGGESTIONS = ["معدل من چقدر است؟", "برنامه مطالعه پیشنهاد بده", "تکالیف این هفته چیست؟"]
SUBJECT_TIPS = {
    "ریاضی": "برای ریاضی، هر روز ۲۰ دقیقه تمرین حل کن و اشتباه‌ها را در یک دفتر خطا بنویس. حل مسئله‌های مشابه بعد از یک روز، یادگیری را تثبیت می‌کند.",
    "علوم": "در علوم تجربی، هر فصل را با یک شکل یا خلاصه یک‌صفحه‌ای جمع‌بندی کن و آزمایش‌های کتاب را ذهنی مرور کن.",
    "ادبیات": "برای ادبیات فارسی، روزانه یک صفحه بخوان و معنی واژه‌های جدید را در دفتر واژگان بنویس. آرایه‌ها را با مثال تمرین کن.",
    "عربی": "در عربی، هر روز ده واژه جدید و یک تمرین ترجمه کار کن؛ مرور قواعد با مثال‌های کوتاه مؤثرتر است.",
    "انگلیسی": "برای انگلیسی، روزانه ۱۵ دقیقه شنیدن و ۱۰ دقیقه نوشتن جمله تمرین کن. واژه‌ها را در جمله یاد بگیر، نه به‌تنهایی.",
}


def _student_context(db: Session, user: User) -> dict | None:
    student = student_for_user(db, user)
    if student is None:
        return None
    report = build_report_card(db, student)
    stats = attendance_stats(db, student.id)
    upcoming = (
        db.query(Assignment)
        .filter(Assignment.class_id == student.class_id)
        .order_by(Assignment.due_date)
        .limit(3)
        .all()
    )
    tuition_remaining = (
        db.query(func.sum(Tuition.amount - Tuition.paid_amount))
        .filter(Tuition.student_id == student.id)
        .scalar()
        or 0
    )
    return {
        "student": student,
        "report": report,
        "attendance": stats,
        "upcoming": upcoming,
        "tuition": int(tuition_remaining),
    }


@router.post("/chat", response_model=AssistantReply)
def chat(
    payload: AssistantRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    text = payload.message.strip()
    lowered = text.replace("ي", "ی").replace("ك", "ک")
    context = _student_context(db, user)

    def reply(message: str, suggestions: list[str] | None = None) -> AssistantReply:
        return AssistantReply(reply=fa(message), suggestions=suggestions or GENERAL_SUGGESTIONS)

    if any(word in lowered for word in ("سلام", "درود", "وقت بخیر", "خوبی")):
        if context:
            name = context["student"].first_name
            return reply(
                f"سلام {name} جان! من دستیار آموزشی مدرسه هستم. می‌توانم معدل، حضور و غیاب، تکالیف و برنامه مطالعه‌ات را بررسی کنم. چه چیزی می‌خواهی بدانی؟"
            )
        if user.role == "teacher":
            return reply(
                "سلام! من دستیار آموزشی مدرسه هستم. می‌توانم در تحلیل نمرات کلاس، حضور و غیاب و برنامه‌ریزی تدریس کمکتان کنم."
            )
        return reply(
            "سلام! من دستیار هوشمند مدرسه هستم. درباره نمرات، حضور و غیاب، تکالیف و روش‌های مطالعه بپرسید تا راهنمایی کنم."
        )

    if context and any(word in lowered for word in ("معدل", "کارنامه", "نمره", "نمرات")):
        report = context["report"]
        best = max((row for row in report.rows if row.final is not None), key=lambda r: r.final, default=None)
        weak = min((row for row in report.rows if row.final is not None), key=lambda r: r.final, default=None)
        message = f"معدل فعلی تو {report.average} از ۲۰ است و رتبه {report.rank} از {report.class_size} نفر در کلاس را داری."
        if best:
            message += f" بهترین درس تو «{best.subject}» با نمره {best.final} است."
        if weak and weak.final is not None and weak.final < 15:
            message += f" پیشنهاد می‌کنم روی «{weak.subject}» تمرکز بیشتری کنی؛ با تمرین روزانه سریع‌تر جبران می‌شود."
        return reply(message, ["نقاط قوت و ضعف من چیست؟", "برنامه مطالعه پیشنهاد بده", "تکالیف این هفته چیست؟"])

    if context and any(word in lowered for word in ("غیبت", "حضور", "تأخیر", "تاخیر")):
        stats = context["attendance"]
        return reply(
            f"در ۳۰ روز گذشته {stats['present']} روز حاضر، {stats['absent']} روز غایب و {stats['late']} روز تأخیر داشته‌ای. نرخ حضور تو {stats['rate']}٪ است."
            + (" حضور منظم، مهم‌ترین عامل موفقیت درسی است." if stats["rate"] < 90 else " روند حضور تو مطلوب است."),
            ["برنامه مطالعه پیشنهاد بده", "تکالیف این هفته چیست؟", "معدل من چقدر است؟"],
        )

    if context and any(word in lowered for word in ("تکلیف", "آزمون", "امتحان")):
        items = context["upcoming"]
        if not items:
            return reply("در حال حاضر تکلیف یا آزمون نزدیکی برای کلاس تو ثبت نشده است.")
        lines = [f"• {item.title} ({item.kind}) — مهلت: {item.due_date}" for item in items]
        return reply("نزدیک‌ترین تکالیف و آزمون‌های تو:\n" + "\n".join(lines), ["برنامه مطالعه پیشنهاد بده", "معدل من چقدر است؟", "برنامه هفتگی من چیست؟"])

    if context and any(word in lowered for word in ("شهریه", "پرداخت", "مالی")):
        remaining = context["tuition"]
        if remaining == 0:
            return reply("شهریه‌های ثبت‌شده برای تو تسویه شده است. از همراهی خانواده‌ات سپاسگزاریم.")
        return reply(f"مانده شهریه ثبت‌شده {remaining:,} تومان است. جزئیات دقیق در بخش «وضعیت شهریه» پنل والدین قابل مشاهده است.".replace(",", "٬"))

    if any(word in lowered for word in ("برنامه", "مطالعه", "برنامه‌ریزی", "برنامه ریزی")):
        return reply(
            "یک برنامه پیشنهادی برای روزهای مدرسه:\n"
            "• ۱۵ دقیقه مرور درس‌های همان روز\n"
            "• ۴۰ دقیقه تمرین درس اصلی (ریاضی یا علوم)\n"
            "• ۱۰ دقیقه استراحت فعال\n"
            "• ۳۰ دقیقه مطالعه درس حفظی\n"
            "• ۱۰ دقیقه جمع‌بندی و نوشتن سه نکته کلیدی\n"
            "هر ۲۵ دقیقه، ۵ دقیقه استراحت کن و هر هفته یک روز را به مرور کل هفته اختصاص بده.",
            ["چطور تمرکز کنم؟", "تکالیف این هفته چیست؟", "معدل من چقدر است؟"],
        )

    if any(word in lowered for word in ("استرس", "اضطراب", "تمرکز", "انگیزه", "خسته")):
        return reply(
            "کمی استرس قبل از آزمون طبیعی است. این کارها کمک می‌کند:\n"
            "• هدف‌های کوچک و قابل انجام تعیین کن.\n"
            "• با تکنیک ۲۵ دقیقه مطالعه و ۵ دقیقه استراحت پیش برو.\n"
            "• پیش از خواب، فردا را سه بخش ساده کن.\n"
            "• به‌جای مقایسه با دیگران، پیشرفت خودت را با هفته قبل بسنج.",
            ["برنامه مطالعه پیشنهاد بده", "تکالیف این هفته چیست؟", "نقاط قوت و ضعف من چیست؟"],
        )

    for subject, tip in SUBJECT_TIPS.items():
        if subject in lowered:
            return reply(tip, ["برنامه مطالعه پیشنهاد بده", "معدل من چقدر است؟", "چطور تمرکز کنم؟"])

    if user.role in ("admin", "teacher") and any(word in lowered for word in ("میانگین", "عملکرد", "کلاس")):
        average = db.query(func.avg(Grade.score)).scalar() or 0
        students = db.query(func.count(Student.id)).filter(Student.is_archived.is_(False)).scalar() or 0
        classes = db.query(func.count(SchoolClass.id)).scalar() or 0
        return reply(
            f"میانگین نمرات مدرسه {round(float(average), 1)} از ۲۰ است. {students} دانش‌آموز در {classes} کلاس تحصیل می‌کنند. برای تحلیل دقیق‌تر، گزارش هر کلاس را در بخش نمرات ببینید.",
            ["نقاط ضعف کلاس‌ها کجاست؟", "برنامه مطالعه پیشنهاد بده", "گزارش حضور و غیاب"],
        )

    return reply(
        "می‌توانم درباره معدل و کارنامه، حضور و غیاب، تکالیف و آزمون‌ها، برنامه مطالعه و روش‌های تمرکز راهنمایی‌ات کنم. سوالت را کمی دقیق‌تر بپرس تا بهتر کمک کنم.",
        GENERAL_SUGGESTIONS,
    )
