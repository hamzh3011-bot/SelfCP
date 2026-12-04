import { Link } from "react-router-dom";
import {
  Award,
  CalendarCheck2,
  CalendarDays,
  GraduationCap,
  Percent,
  RefreshCw,
  Wallet,
} from "lucide-react";
import { Card } from "../../components/ui/Card";
import { StatCard } from "../../components/ui/StatCard";
import { AnnouncementList } from "../../components/dashboard/AnnouncementList";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";
import { faDate, faNumber, faPercent, faScore, faShortDate } from "../../lib/format";

function money(value: number) {
  return `${faNumber(value)} تومان`;
}

export function ParentDashboard() {
  const { data, loading, error, reload } = useApi(() => api.panels.parent(), []);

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
            <p className="state__title">اطلاعات فرزند شما دریافت نشد</p>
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

  return (
    <div className="page">
      <section className="hero">
        <div className="hero__content">
          <span className="hero__eyebrow">
            <CalendarDays size={13} />
            {faDate(new Date())}
          </span>
          <h1>سلام، والدین {data.student.first_name}</h1>
          <p>
            {data.student.full_name} در کلاس {data.student.class_name} • معدل {faScore(data.stats.average)} • رتبه{" "}
            {faNumber(data.stats.rank)} از {faNumber(data.stats.class_size)}
          </p>
          <div className="hero__actions">
            <Link className="btn btn--on-dark" to="/parent/grades">
              <Award size={16} />
              کارنامه فرزند
            </Link>
            <Link className="btn btn--on-dark" to="/parent/attendance">
              <CalendarCheck2 size={16} />
              حضور و غیاب
            </Link>
            <Link className="btn btn--on-dark" to="/parent/tuition">
              <Wallet size={16} />
              وضعیت شهریه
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
            <Percent size={12} />
            حضور {faPercent(data.stats.attendance_rate)}
          </span>
          <span className="hero__chip hero__chip--b">
            <Wallet size={12} />
            مانده {money(data.stats.tuition_remaining)}
          </span>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard label="معدل فرزند" value={faScore(data.stats.average)} hint="از ۲۰" icon={Award} tint="blue" />
        <StatCard label="رتبه کلاس" value={faNumber(data.stats.rank)} hint={`از ${faNumber(data.stats.class_size)} نفر`} icon={Award} tint="amber" />
        <StatCard label="نرخ حضور" value={faPercent(data.stats.attendance_rate)} hint={`${faNumber(data.stats.absent)} روز غیبت`} icon={Percent} tint="teal" />
        <StatCard label="مانده شهریه" value={money(data.stats.tuition_remaining)} hint="مجموع صورتحساب‌های باز" icon={Wallet} tint="violet" />
      </section>

      <section className="dash-grid">
        <Card className="span-2" title="برنامه امروز" subtitle={faDate(new Date())}>
          {data.today_schedule.length === 0 ? (
            <div className="state">
              <p className="state__title">امروز کلاسی در برنامه نیست</p>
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

        <Card title="تکالیف پیش رو" subtitle="وضعیت انجام تکالیف فرزند">
          {data.upcoming.length === 0 ? (
            <div className="state">
              <p className="state__title">تکلیف معوقی نیست</p>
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

        <Card title="دبیران کلاس" subtitle="ارتباط مستقیم با معلمان">
          <div className="teacher-list">
            {(data.teachers ?? []).slice(0, 6).map((teacher, index) => (
              <div className="teacher-row" key={`${teacher.name}-${index}`}>
                <span className="avatar avatar--sm">{teacher.name.slice(0, 1)}</span>
                <div>
                  <strong>{teacher.name}</strong>
                  <span>{teacher.subject}</span>
                </div>
                {teacher.user_id && (
                  <Link className="btn btn--ghost btn--xs" to="/parent/messages">
                    پیام
                  </Link>
                )}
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
