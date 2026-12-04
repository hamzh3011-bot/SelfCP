import { Link } from "react-router-dom";
import {
  CalendarCheck2,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  Layers,
  RefreshCw,
  School,
  Sparkles,
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { StatCard } from "../../components/ui/StatCard";
import { AttendanceDonut } from "../../components/charts/AttendanceDonut";
import { AnnouncementList } from "../../components/dashboard/AnnouncementList";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";
import { faDate, faNumber, faShortDate } from "../../lib/format";
import type { AttendanceStat } from "../../types";

export function TeacherDashboard() {
  const { data, loading, error, reload } = useApi(() => api.panels.teacher(), []);

  if (loading) {
    return (
      <div className="page">
        <div className="skeleton" style={{ height: 170, borderRadius: "var(--radius-xl)" }} />
        <div className="stat-grid">
          {[0, 1, 2, 3].map((item) => (
            <div className="skeleton skeleton--card" key={item} />
          ))}
        </div>
        <div className="skeleton" style={{ height: 320 }} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="page">
        <Card>
          <div className="state">
            <span className="state__icon">
              <RefreshCw size={22} />
            </span>
            <p className="state__title">اطلاعات پنل معلم دریافت نشد</p>
            <p className="state__text">{error}</p>
            <button className="btn btn--primary" onClick={reload} type="button">
              <RefreshCw size={15} />
              تلاش دوباره
            </button>
          </div>
        </Card>
      </div>
    );
  }

  const attendance: AttendanceStat = {
    ...data.attendance_today,
    total: data.attendance_today.present + data.attendance_today.absent + data.attendance_today.late,
  };

  return (
    <div className="page">
      <section className="hero">
        <div className="hero__content">
          <span className="hero__eyebrow">
            <CalendarDays size={13} />
            {faDate(new Date())}
          </span>
          <h1>سلام، {data.teacher.full_name}</h1>
          <p>
            امروز {faNumber(data.stats.today_lessons)} زنگ کلاس دارید و {faNumber(data.stats.ungraded)} پاسخ
            منتظر نمره‌گذاری است.
          </p>
          <div className="hero__actions">
            <Link className="btn btn--on-dark" to="/teacher/grades">
              <ClipboardList size={16} />
              ثبت نمره
            </Link>
            <Link className="btn btn--on-dark" to="/teacher/attendance">
              <CalendarCheck2 size={16} />
              حضور و غیاب
            </Link>
            <Link className="btn btn--on-dark" to="/teacher/assignments">
              <Sparkles size={16} />
              تکلیف جدید
            </Link>
          </div>
        </div>
        <div className="hero__art" aria-hidden="true">
          <span className="hero__ring hero__ring--1" />
          <span className="hero__ring hero__ring--2" />
          <span className="hero__ring hero__ring--3" />
          <div className="hero__seal">
            <GraduationCap size={42} strokeWidth={1.6} />
          </div>
          <span className="hero__chip hero__chip--a">{data.teacher.specialty || "دبیر"}</span>
          <span className="hero__chip hero__chip--b">
            <Layers size={12} />
            {faNumber(data.stats.subjects)} درس
          </span>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard label="کلاس‌های من" value={faNumber(data.stats.classes)} hint="کلاس‌های تحت تدریس" icon={School} tint="blue" />
        <StatCard label="دانش‌آموزان" value={faNumber(data.stats.students)} hint="در همه کلاس‌ها" icon={GraduationCap} tint="teal" />
        <StatCard label="دروس" value={faNumber(data.stats.subjects)} hint="درس‌های تخصصی" icon={Layers} tint="amber" />
        <StatCard label="منتظر نمره" value={faNumber(data.stats.ungraded)} hint="پاسخ‌های تحویل‌شده" icon={ClipboardList} tint="violet" />
      </section>

      <section className="dash-grid">
        <Card className="span-2" title="برنامه امروز" subtitle={faDate(new Date())}>
          {data.today_schedule.length === 0 ? (
            <div className="state">
              <p className="state__title">امروز کلاسی در برنامه نیست</p>
              <p className="state__text">برنامه هفتگی شما در بخش کلاس‌ها قابل مشاهده است.</p>
            </div>
          ) : (
            <div className="lesson-list">
              {data.today_schedule.map((lesson) => (
                <div className="lesson-row" key={`${lesson.period}-${lesson.class_name}`}>
                  <span className="lesson-row__period">{lesson.period_label}</span>
                  <div>
                    <strong>{lesson.subject}</strong>
                    <span>{lesson.class_name}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="حضور امروز" subtitle="دانش‌آموزان کلاس‌های شما">
          <AttendanceDonut attendance={attendance} />
        </Card>

        <Card title="کلاس‌های من" subtitle="ورود سریع به کلاس‌ها">
          <div className="class-list">
            {data.classes.map((item) => (
              <Link to="/teacher/classes" className="class-row" key={item.id}>
                <span className="class-row__badge">{item.name.slice(0, 1)}</span>
                <div>
                  <strong>{item.name}</strong>
                  <span>{faNumber(item.student_count)} دانش‌آموز</span>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <Card className="span-2" title="آخرین تکالیف و آزمون‌ها" subtitle="موارد اخیر ثبت‌شده">
          {data.recent_assignments.length === 0 ? (
            <div className="state">
              <p className="state__title">تکلیفی ثبت نشده است</p>
            </div>
          ) : (
            <div className="table-wrap table-wrap--flat">
              <table className="table">
                <thead>
                  <tr>
                    <th>عنوان</th>
                    <th>نوع</th>
                    <th>کلاس</th>
                    <th>مهلت</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_assignments.map((item) => (
                    <tr key={item.id}>
                      <td className="strong">{item.title}</td>
                      <td>
                        <span className="badge badge--primary">{item.kind}</span>
                      </td>
                      <td>{item.class_name}</td>
                      <td>{faShortDate(item.due_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="اطلاعیه‌ها" subtitle="آخرین اطلاعیه‌های مدرسه">
          <AnnouncementList announcements={data.announcements} />
        </Card>
      </section>
    </div>
  );
}
