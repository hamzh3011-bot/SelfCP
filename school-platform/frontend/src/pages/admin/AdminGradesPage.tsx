import { RefreshCw } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { GradesManager } from "../../components/GradesManager";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";

export function AdminGradesPage() {
  const classes = useApi(() => api.classes.list(), []);
  const subjects = useApi(() => api.subjects.list(), []);

  if (classes.error || subjects.error) {
    return (
      <div className="page">
        <Card>
          <div className="state">
            <span className="state__icon">
              <RefreshCw size={22} />
            </span>
            <p className="state__title">اطلاعات کلاس‌ها و دروس دریافت نشد</p>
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
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader title="نمرات" subtitle="ثبت نمره، مشاهده کارنامه و میانگین کلاس" />
      {classes.loading || subjects.loading || !classes.data || !subjects.data ? (
        <div className="skeleton" style={{ height: 420 }} />
      ) : (
        <GradesManager classes={classes.data} subjects={subjects.data} />
      )}
    </div>
  );
}
