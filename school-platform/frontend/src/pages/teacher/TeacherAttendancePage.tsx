import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { AttendanceManager } from "../../components/AttendanceManager";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";

export function TeacherAttendancePage() {
  const classes = useApi(() => api.classes.list(), []);

  return (
    <div className="page">
      <PageHeader title="حضور و غیاب" subtitle="ثبت حضور دانش‌آموزان کلاس‌های تحت تدریس" />
      {classes.loading || !classes.data ? (
        <div className="skeleton" style={{ height: 420 }} />
      ) : (
        <AttendanceManager classes={classes.data} />
      )}
      {classes.error && (
        <Card>
          <div className="state">
            <p className="state__title">فهرست کلاس‌ها دریافت نشد</p>
            <p className="state__text">{classes.error}</p>
          </div>
        </Card>
      )}
    </div>
  );
}
