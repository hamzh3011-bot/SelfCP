import { useState } from "react";
import { BookOpen, CalendarDays, RefreshCw, Users } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { ScheduleGrid } from "../../components/ScheduleGrid";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";
import { faNumber, faPercent, faScore, toPersianDigits } from "../../lib/format";

export function TeacherClassesPage() {
  const { data, loading, error, reload } = useApi(() => api.panels.teacherClasses(), []);
  const [selected, setSelected] = useState<number | null>(null);

  if (loading) {
    return (
      <div className="page">
        <div className="skeleton" style={{ height: 120 }} />
        <div className="skeleton" style={{ height: 380 }} />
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
            <p className="state__title">فهرست کلاس‌ها دریافت نشد</p>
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

  const current = data.find((item) => item.id === (selected ?? data[0]?.id));

  const days = Array.from({ length: 5 }, (_, index) => ({
    day: index,
    label: ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه"][index],
    items: (current?.schedule ?? []).filter((row) => row.day === index),
  }));

  return (
    <div className="page">
      <PageHeader
        title="کلاس‌ها و دانش‌آموزان"
        subtitle="کلاس‌های تحت تدریس، برنامه هفتگی و فهرست دانش‌آموزان"
        badge={`${faNumber(data.length)} کلاس`}
      />

      <div className="chip-row">
        {data.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`chip ${current?.id === item.id ? "is-active" : ""}`}
            onClick={() => setSelected(item.id)}
          >
            {item.name}
            <span className="chip__count">{faNumber(item.student_count)}</span>
          </button>
        ))}
      </div>

      {current && (
        <>
          <Card
            title={current.name}
            subtitle={`${faNumber(current.student_count)} دانش‌آموز • ${faNumber(current.subjects.length)} درس`}
            action={
              <div className="chip-row chip-row--tight">
                {current.subjects.map((subject) => (
                  <span className="badge badge--accent" key={subject.id}>
                    <BookOpen size={11} />
                    {subject.name}
                  </span>
                ))}
              </div>
            }
          >
            <h3 className="mini-title">
              <CalendarDays size={14} />
              برنامه هفتگی
            </h3>
            <ScheduleGrid days={days} />
          </Card>

          <Card title="دانش‌آموزان کلاس" subtitle="معدل و نرخ حضور" action={<Users size={16} />}>
            <div className="table-wrap table-wrap--flat">
              <table className="table">
                <thead>
                  <tr>
                    <th>دانش‌آموز</th>
                    <th>کد</th>
                    <th>معدل</th>
                    <th>حضور</th>
                  </tr>
                </thead>
                <tbody>
                  {current.students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <div className="cell-user">
                          <span className="avatar avatar--sm">{student.first_name.slice(0, 1)}</span>
                          <strong>{student.full_name}</strong>
                        </div>
                      </td>
                      <td className="num">{toPersianDigits(student.student_code)}</td>
                      <td>
                        <span className="score is-high">{faScore(student.average)}</span>
                      </td>
                      <td>{faPercent(student.attendance_rate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
