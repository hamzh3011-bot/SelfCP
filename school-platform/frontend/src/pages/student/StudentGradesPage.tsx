import { Printer } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { ReportCardView } from "../../components/ReportCardView";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";

export function StudentGradesPage() {
  const { data, loading } = useApi(() => api.panels.studentReport(), []);

  return (
    <div className="page">
      <PageHeader
        title="نمرات و کارنامه"
        subtitle="نتیجه نیمسال‌ها، معدل و رتبه کلاس"
        actions={
          <button className="btn btn--soft" onClick={() => window.print()} type="button">
            <Printer size={16} />
            چاپ کارنامه
          </button>
        }
      />
      {loading || !data ? (
        <div className="skeleton" style={{ height: 420 }} />
      ) : (
        <Card title="کارنامه تحصیلی" subtitle="سال تحصیلی ۱۴۰۵–۱۴۰۶">
          <ReportCardView report={data} />
        </Card>
      )}
    </div>
  );
}
