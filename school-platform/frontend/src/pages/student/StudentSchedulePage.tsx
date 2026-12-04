import { PageHeader } from "../../components/ui/PageHeader";
import { Card } from "../../components/ui/Card";
import { ScheduleGrid } from "../../components/ScheduleGrid";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";

export function StudentSchedulePage() {
  const { data, loading } = useApi(() => api.panels.studentSchedule(), []);

  return (
    <div className="page">
      <PageHeader
        title="برنامه هفتگی"
        subtitle={data ? `کلاس ${data.class_name}` : "برنامه درسی هفته"}
      />
      {loading || !data ? (
        <div className="skeleton" style={{ height: 420 }} />
      ) : (
        <Card title="برنامه درسی" subtitle="از شنبه تا چهارشنبه">
          <ScheduleGrid days={data.days} />
        </Card>
      )}
    </div>
  );
}
