import { PageHeader } from "../../components/ui/PageHeader";
import { GradesManager } from "../../components/GradesManager";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";

export function TeacherGradesPage() {
  const classes = useApi(() => api.classes.list(), []);
  const subjects = useApi(() => api.subjects.list(), []);

  return (
    <div className="page">
      <PageHeader title="ثبت نمرات" subtitle="ثبت نمره برای دروس و کلاس‌های تحت تدریس شما" />
      {classes.loading || subjects.loading || !classes.data || !subjects.data ? (
        <div className="skeleton" style={{ height: 420 }} />
      ) : (
        <GradesManager classes={classes.data} subjects={subjects.data} />
      )}
    </div>
  );
}
