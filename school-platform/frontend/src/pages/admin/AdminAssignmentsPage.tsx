import { RefreshCw } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { AssignmentsManager } from "../../components/AssignmentsManager";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";

export function AdminAssignmentsPage() {
  const classes = useApi(() => api.classes.list(), []);
  const subjects = useApi(() => api.subjects.list(), []);

  return (
    <div className="page">
      <PageHeader title="تکالیف و آزمون‌ها" subtitle="مدیریت تکالیف، آزمون‌ها و پیگیری پاسخ‌ها" />
      {classes.error || subjects.error ? (
        <Card>
          <div className="state">
            <span className="state__icon">
              <RefreshCw size={22} />
            </span>
            <p className="state__title">اطلاعات پایه دریافت نشد</p>
            <p className="state__text">{classes.error ?? subjects.error}</p>
            <button
              className="btn btn--primary"
              onClick={() => {
                classes.reload();
                subjects.reload();
              }}
              type="button"
            >
              <RefreshCw size={15} />
              تلاش دوباره
            </button>
          </div>
        </Card>
      ) : classes.loading || subjects.loading || !classes.data || !subjects.data ? (
        <div className="skeleton" style={{ height: 420 }} />
      ) : (
        <AssignmentsManager classes={classes.data} subjects={subjects.data} />
      )}
    </div>
  );
}
