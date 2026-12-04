import { useMemo, useState } from "react";
import { CheckCircle2, ClipboardList, RefreshCw } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { Tabs } from "../../components/ui/Tabs";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../lib/api";
import { errorMessage, useApi } from "../../lib/useApi";
import { faNumber, faScore, faShortDate } from "../../lib/format";
import type { StudentAssignment } from "../../types";

export function StudentAssignmentsPage() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi(() => api.panels.studentAssignments(), []);
  const [tab, setTab] = useState("all");
  const [submitting, setSubmitting] = useState<number | null>(null);

  const rows = useMemo(() => {
    const items = data ?? [];
    if (tab === "pending") return items.filter((item) => item.status !== "انجام شد");
    if (tab === "done") return items.filter((item) => item.status === "انجام شد");
    return items;
  }, [data, tab]);

  const submit = async (row: StudentAssignment) => {
    setSubmitting(row.id);
    try {
      await api.assignments.submit(row.id);
      toast("تکلیف به‌عنوان انجام‌شده ثبت شد.");
      reload();
    } catch (error) {
      toast(errorMessage(error, "ثبت تحویل تکلیف انجام نشد."), "error");
    } finally {
      setSubmitting(null);
    }
  };

  const columns: Column<StudentAssignment>[] = [
    {
      key: "title",
      header: "تکلیف",
      render: (row) => (
        <div>
          <strong>{row.title}</strong>
          <div className="muted small">{row.description}</div>
        </div>
      ),
    },
    { key: "subject", header: "درس", width: "120px", render: (row) => row.subject },
    { key: "kind", header: "نوع", width: "90px", render: (row) => <StatusBadge status={row.kind} /> },
    {
      key: "due",
      header: "مهلت",
      width: "150px",
      render: (row) => (
        <span className={row.overdue ? "text-danger" : ""}>{faShortDate(row.due_date)}</span>
      ),
    },
    {
      key: "status",
      header: "وضعیت",
      width: "120px",
      render: (row) => <StatusBadge status={row.overdue && row.status !== "انجام شد" ? "معوق" : row.status} />,
    },
    {
      key: "score",
      header: "نمره",
      width: "90px",
      align: "center",
      render: (row) => (row.score === null ? <span className="muted">—</span> : <span className="score is-high">{faScore(row.score)}</span>),
    },
    {
      key: "actions",
      header: "",
      width: "140px",
      align: "end",
      render: (row) =>
        row.status === "انجام شد" ? (
          <span className="muted small">
            <CheckCircle2 size={13} /> تحویل شده
          </span>
        ) : (
          <button
            className="btn btn--soft btn--xs"
            type="button"
            onClick={() => submit(row)}
            disabled={submitting === row.id}
          >
            {submitting === row.id ? "در حال ثبت…" : "تحویل تکلیف"}
          </button>
        ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="تکالیف و آزمون‌ها"
        subtitle="فهرست تکالیف، مهلت تحویل و نمرات"
        badge={`${faNumber(data?.length ?? 0)} مورد`}
      />

      <Card
        action={
          <button className="btn btn--ghost btn--sm" onClick={reload} type="button">
            <RefreshCw size={14} />
            به‌روزرسانی
          </button>
        }
      >
        <Tabs
          tabs={[
            { key: "all", label: "همه", badge: data?.length ?? 0 },
            { key: "pending", label: "در انتظار", badge: (data ?? []).filter((item) => item.status !== "انجام شد").length },
            { key: "done", label: "انجام‌شده", badge: (data ?? []).filter((item) => item.status === "انجام شد").length },
          ]}
          value={tab}
          onChange={setTab}
        />
        {error ? (
          <div className="state">
            <span className="state__icon">
              <ClipboardList size={22} />
            </span>
            <p className="state__title">دریافت تکالیف انجام نشد</p>
            <p className="state__text">{error}</p>
          </div>
        ) : (
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            loading={loading}
            emptyTitle="تکلیفی در این بخش نیست"
            emptyText="با تغییر زبانه، موارد دیگر را ببینید."
          />
        )}
      </Card>
    </div>
  );
}
