import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  CalendarCheck2,
  CalendarDays,
  GraduationCap,
  Megaphone,
  Plus,
  RefreshCw,
  School,
  TrendingUp,
  Users,
} from "lucide-react";
import { AttendanceDonut } from "../../components/charts/AttendanceDonut";
import { GradeBars } from "../../components/charts/GradeBars";
import { PerformanceChart } from "../../components/charts/PerformanceChart";
import { ActivityFeed } from "../../components/dashboard/ActivityFeed";
import { AnnouncementList } from "../../components/dashboard/AnnouncementList";
import { TopStudents } from "../../components/dashboard/TopStudents";
import { Card } from "../../components/ui/Card";
import { StatCard } from "../../components/ui/StatCard";
import { useAuth } from "../../context/AuthContext";
import { ApiError, api } from "../../lib/api";
import { faDate, faNumber, faPercent, faScore } from "../../lib/format";
import type { DashboardData } from "../../types";

function DashboardSkeleton() {
  return (
    <div className="page" aria-busy="true" aria-label="در حال دریافت اطلاعات داشبورد">
      <div className="skeleton" style={{ height: 170, borderRadius: "var(--radius-xl)" }} />
      <div className="stat-grid">
        {[0, 1, 2, 3].map((item) => (
          <div className="skeleton skeleton--card" key={item} />
        ))}
      </div>
      <div className="dash-grid">
        <div className="skeleton span-2" style={{ height: 330 }} />
        <div className="skeleton" style={{ height: 330 }} />
      </div>
    </div>
  );
}

export function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .adminDashboard()
      .then(setData)
      .catch((err) => {
        setError(
          err instanceof ApiError ? err.message : "دریافت اطلاعات داشبورد با خطا مواجه شد."
        );
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <DashboardSkeleton />;

  if (error || !data) {
    return (
      <div className="page">
        <Card>
          <div className="state">
            <span className="state__icon">
              <RefreshCw size={22} />
            </span>
            <p className="state__title">اطلاعات داشبورد دریافت نشد</p>
            <p className="state__text">{error ?? "لطفاً دوباره تلاش کنید."}</p>
            <button className="btn btn--primary" onClick={load}>
              <RefreshCw size={15} />
              تلاش دوباره
            </button>
          </div>
        </Card>
      </div>
    );
  }

  const attendanceRate =
    data.attendance.total > 0 ? (data.attendance.present / data.attendance.total) * 100 : 0;
  const today = faDate(new Date());

  return (
    <div className="page">
      <section className="hero">
        <div className="hero__content">
          <span className="hero__eyebrow">
            <CalendarDays size={13} />
            {today}
          </span>
          <h1>سلام، {user?.full_name}</h1>
          <p>
            {faNumber(data.student_count)} دانش‌آموز در {faNumber(data.class_count)} کلاس مشغول
            تحصیل هستند. وضعیت امروز مدرسه را در یک نگاه ببینید.
          </p>
          <div className="hero__actions">
            <Link className="btn btn--on-dark" to="/admin/grades">
              <Plus size={16} />
              ثبت نمره
            </Link>
            <Link className="btn btn--on-dark" to="/admin/attendance">
              <CalendarCheck2 size={16} />
              حضور و غیاب
            </Link>
            <Link className="btn btn--on-dark" to="/admin/announcements">
              <Megaphone size={16} />
              اطلاعیه جدید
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
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#34d399",
                display: "inline-block",
              }}
            />
            حضور امروز {faPercent(attendanceRate)}
          </span>
          <span className="hero__chip hero__chip--b">
            <Award size={12} />
            میانگین {faScore(data.average_score)}
          </span>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard
          label="دانش‌آموزان"
          value={faNumber(data.student_count)}
          hint="در سه پایه تحصیلی"
          icon={GraduationCap}
          tint="blue"
        />
        <StatCard
          label="معلمان"
          value={faNumber(data.teacher_count)}
          hint="در حوزه‌های تخصصی مختلف"
          icon={Users}
          tint="teal"
        />
        <StatCard
          label="کلاس‌ها"
          value={faNumber(data.class_count)}
          hint="کلاس فعال در سال تحصیلی"
          icon={School}
          tint="amber"
        />
        <StatCard
          label="میانگین نمرات"
          value={faScore(data.average_score)}
          hint="از ۲۰ • نیمسال اول"
          icon={TrendingUp}
          tint="violet"
        />
      </section>

      <section className="dash-grid">
        <Card
          className="span-2"
          title="روند عملکرد تحصیلی"
          subtitle="میانگین نمرات در هفته‌های اخیر"
          action={<span className="badge badge--primary">میانگین {faScore(data.average_score)}</span>}
        >
          <PerformanceChart data={data.trend} />
        </Card>

        <Card title="حضور و غیاب امروز" subtitle={today}>
          <AttendanceDonut attendance={data.attendance} />
        </Card>

        <Card title="آمار پایه‌های تحصیلی" subtitle="توزیع دانش‌آموزان و میانگین نمرات">
          <GradeBars stats={data.grade_stats} />
        </Card>

        <Card
          className="span-2"
          title="آخرین فعالیت‌ها"
          subtitle="رویدادهای اخیر سامانه"
          action={<span className="badge">{faNumber(data.activities.length)} رویداد</span>}
        >
          <ActivityFeed activities={data.activities} />
        </Card>

        <Card
          className="span-2"
          title="اطلاعیه‌ها"
          subtitle="آخرین اطلاعیه‌های منتشرشده مدرسه"
          action={
            <Link className="btn btn--soft" to="/admin/announcements" style={{ height: 34, fontSize: 12 }}>
              همه اطلاعیه‌ها
            </Link>
          }
        >
          <AnnouncementList announcements={data.announcements} />
        </Card>

        <Card title="دانش‌آموزان برتر" subtitle="بر اساس میانگین نمرات">
          <TopStudents students={data.top_students} />
        </Card>
      </section>
    </div>
  );
}
