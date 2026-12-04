import { Link } from "react-router-dom";
import {
  Award,
  CalendarCheck2,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  Percent,
  RefreshCw,
  Trophy,
  Video,
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { StatCard } from "../../components/ui/StatCard";
import { AnnouncementList } from "../../components/dashboard/AnnouncementList";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";
import { faDate, faNumber, faPercent, faScore, faShortDate } from "../../lib/format";

export function StudentDashboard() {
  const { data, loading, error, reload } = useApi(() => api.panels.student(), []);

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
            <p className="state__title">اطلاعات پنل دانش‌آموز دریافت نشد</p>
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

  const pending = data.upcoming.filter((item) => item.status === "در انتظار").length;

  return (
    <div className="page">
      <section className="hero">
        <div className="hero__content">
          <span className="hero__eyebrow">
            <CalendarDays size={13} />
            {faDate(new Date())}
          </span>
          <h1>سلام، {data.student.first_name} جان</h1>
          <p>
            کلاس {data.student.class_name} • معدل {faScore(data.stats.average)} از ۲۰ • رتبه{" "}
            {faNumber(data.stats.rank)} از {faNumber(data.stats.class_size)}
          </p>
          <div className="hero__actions">
            <Link className="btn btn--on-dark" to="/student/assignments">
              <ClipboardList size={16} />
              تکالیف من
            </Link>
            <Link className="btn btn--on-dark" to="/student/grades">
              <Award size={16} />
              کارنامه
            </Link>
            <Link className="btn btn--on-dark" to="/student/schedule">
              <CalendarCheck2 size={16} />
              برنامه هفتگی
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
          <span className="hero__chip hero__chip--a">
            <Trophy size={12} />
            رتبه {faNumber(data.stats.rank)} کلاس
          </span>
          <span className="hero__chip hero__chip--b">
            <Percent size={12} />
            حضور {faPercent(data.stats.attendance_rate)}
          </span>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard label="معدل کل" value={faScore(data.stats.average)} hint="از ۲۰" icon={Award} tint="blue" />
        <StatCard label="رتبه کلاس" value={faNumber(data.stats.rank)} hint={`از ${faNumber(data.stats.class_size)} نفر`} icon={Trophy} tint="amber" />
        <StatCard label="نرخ حضور" value={faPercent(data.stats.attendance_rate)} hint={`${faNumber(data.stats.absent)} روز غیبت`} icon={Percent} tint="teal" />
        <StatCard label="تکالیف باقی‌مانده" value={faNumber(pending)} hint="در انتظار انجام" icon={ClipboardList} tint="violet" />
      </section>

      {data.next_session && (
        <section className="live-banner">
          <span className="live-banner__icon">
            <Video size={18} />
          </span>
          <div>
            <strong>{data.next_session.title}</strong>
            <span>
              {faShortDate(data.next_session.starts_at)} • کد ورود <span className="ltr">{data.next_session.join_code}</span>
            </span>
          </div>
          <Link className="btn btn--primary btn--sm" to="/student/live">
            ورود به کلاس
          </Link>
        </section>
      )}

      <section className="dash-grid">
        <Card className="span-2" title="برنامه امروز" subtitle={faDate(new Date())}>
          {data.today_schedule.length === 0 ? (
            <div className="state">
              <p className="state__title">امروز کلاسی در برنامه نیست</p>
              <p className="state__text">برنامه هفتگی کامل در بخش برنامه هفتگی است.</p>
            </div>
          ) : (
            <div className="lesson-list">
              {data.today_schedule.map((lesson) => (
                <div className="lesson-row" key={`${lesson.period}-${lesson.subject}`}>
                  <span className="lesson-row__period">{lesson.period_label}</span>
                  <div>
                    <strong>{lesson.subject}</strong>
                    <span>{lesson.teacher}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="تکالیف پیش رو" subtitle="نزدیک‌ترین موارد">
          {data.upcoming.length === 0 ? (
            <div className="state">
              <p className="state__title">تکلیف جدیدی نیست</p>
            </div>
          ) : (
            <div className="todo-list">
              {data.upcoming.map((item) => (
                <div className={`todo-row ${item.overdue ? "is-overdue" : ""}`} key={item.id}>
                  <div>
                    <strong>{item.title}</strong>
                    <span>
                      {item.subject} • {faShortDate(item.due_date)}
                    </span>
                  </div>
                  <span className={`badge ${item.status === "انجام شد" ? "badge--success" : "badge--warning"}`}>
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="کارنامه در یک نگاه" subtitle="نمره نهایی هر درس">
          <div className="bar-list">
            {data.report_summary.map((row) => (
              <div className="bar-row" key={row.subject}>
                <span>{row.subject}</span>
                <div className="track">
                  <div
                    className={`track__fill ${row.final !== null && row.final >= 17 ? "track__fill--accent" : ""}`}
                    style={{ width: `${Math.min(100, ((row.final ?? 0) / 20) * 100)}%` }}
                  />
                </div>
                <b>{row.final === null ? "—" : faScore(row.final)}</b>
              </div>
            ))}
          </div>
        </Card>

        <Card className="span-2" title="آخرین نمرات" subtitle="نمرات ثبت‌شده اخیر">
          <div className="table-wrap table-wrap--flat">
            <table className="table">
              <thead>
                <tr>
                  <th>درس</th>
                  <th>نیمسال</th>
                  <th style={{ textAlign: "center" }}>نمره</th>
                </tr>
              </thead>
              <tbody>
                {data.recent_grades.map((row, index) => (
                  <tr key={`${row.subject}-${index}`}>
                    <td className="strong">{row.subject}</td>
                    <td>{row.term}</td>
                    <td style={{ textAlign: "center" }}>
                      <span className="score is-high">{faScore(row.score)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="اطلاعیه‌ها" subtitle="اطلاعیه‌های مدرسه">
          <AnnouncementList announcements={data.announcements} />
        </Card>
      </section>
    </div>
  );
}
