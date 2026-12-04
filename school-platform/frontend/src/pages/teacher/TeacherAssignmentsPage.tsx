import { PageHeader } from "../../components/ui/PageHeader";
import { AssignmentsManager } from "../../components/AssignmentsManager";
import { ResourcesManager } from "../../components/ResourcesManager";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";

export function TeacherAssignmentsPage() {
  const classes = useApi(() => api.classes.list(), []);
  const subjects = useApi(() => api.subjects.list(), []);

  return (
    <div className="page">
      <PageHeader title="تکالیف و آزمون‌ها" subtitle="ثبت تکلیف، آزمون و نمره‌گذاری پاسخ‌ها" />
      {classes.loading || subjects.loading || !classes.data || !subjects.data ? (
        <div className="skeleton" style={{ height: 420 }} />
      ) : (
        <>
          <AssignmentsManager classes={classes.data} subjects={subjects.data} />
          <ResourcesManager subjects={subjects.data} />
        </>
      )}
    </div>
  );
}
