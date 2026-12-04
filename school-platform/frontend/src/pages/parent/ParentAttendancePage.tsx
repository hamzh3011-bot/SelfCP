import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { AttendanceCalendar } from "../../components/AttendanceCalendar";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";

export function ParentAttendancePage() {
  const { data, loading } = useApi(() => api.panels.parentAttendance(), []);

  return (
    <div className="page">
      <PageHeader
        title="حضور و غیاب"
        subtitle={data ? `${data.student_name} • کلاس ${data.class_name}` : "گزارش حضور فرزند"}
      />
      {loading || !data ? (
        <div className="skeleton" style={{ height: 380 }} />
      ) : (
        <Card title="گزارش ۴۵ روز گذشته" subtitle="وضعیت حضور در روزهای مدرسه">
          <AttendanceCalendar data={data} />
        </Card>
      )}
    </div>
  );
}
