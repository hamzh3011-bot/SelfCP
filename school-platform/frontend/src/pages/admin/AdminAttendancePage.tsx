import { RefreshCw } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { AttendanceManager } from "../../components/AttendanceManager";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";

export function AdminAttendancePage() {
  const classes = useApi(() => api.classes.list(), []);

  return (
    <div className="page">
      <PageHeader title="حضور و غیاب" subtitle="ثبت روزانه و گزارش حضور دانش‌آموزان" />
      {classes.error ? (
        <Card>
          <div className="state">
            <span className="state__icon">
              <RefreshCw size={22} />
            </span>
            <p className="state__title">فهرست کلاس‌ها دریافت نشد</p>
            <p className="state__text">{classes.error}</p>
            <button className="btn btn--primary" onClick={classes.reload} type="button">
              <RefreshCw size={15} />
              تلاش دوباره
            </button>
          </div>
        </Card>
      ) : classes.loading || !classes.data ? (
        <div className="skeleton" style={{ height: 420 }} />
      ) : (
        <AttendanceManager classes={classes.data} />
      )}
    </div>
  );
}
