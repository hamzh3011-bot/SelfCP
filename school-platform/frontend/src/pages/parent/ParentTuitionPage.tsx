import { CheckCircle2, Clock3, Info, Wallet } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";
import { faNumber, faShortDate } from "../../lib/format";
import type { ParentTuitionBill } from "../../types";

function money(value: number) {
  return `${faNumber(value)} تومان`;
}

export function ParentTuitionPage() {
  const { data, loading } = useApi(() => api.panels.parentTuition(), []);
  const bills = data ?? [];
  const totals = {
    total: bills.reduce((sum, bill) => sum + bill.amount, 0),
    paid: bills.reduce((sum, bill) => sum + bill.paid_amount, 0),
    remaining: bills.reduce((sum, bill) => sum + bill.remaining, 0),
  };

  const columns: Column<ParentTuitionBill>[] = [
    { key: "title", header: "عنوان", render: (bill) => <strong>{bill.title}</strong> },
    { key: "amount", header: "مبلغ", width: "160px", render: (bill) => money(bill.amount) },
    { key: "paid", header: "پرداخت‌شده", width: "160px", render: (bill) => money(bill.paid_amount) },
    { key: "remaining", header: "مانده", width: "160px", render: (bill) => money(bill.remaining) },
    { key: "due", header: "سررسید", width: "140px", render: (bill) => faShortDate(bill.due_date) },
    { key: "status", header: "وضعیت", width: "140px", render: (bill) => <StatusBadge status={bill.status} /> },
  ];

  return (
    <div className="page">
      <PageHeader title="وضعیت شهریه" subtitle="صورتحساب‌ها و سوابق پرداخت خانواده" />

      <section className="stat-grid stat-grid--3">
        <div className="card stat-card">
          <div className="stat-card__top">
            <span className="stat-card__icon tint-blue">
              <Wallet size={21} />
            </span>
          </div>
          <div className="stat-card__value num">{money(totals.total)}</div>
          <div className="stat-card__label">کل شهریه</div>
          <div className="stat-card__hint">مجموع صورتحساب‌های صادرشده</div>
        </div>
        <div className="card stat-card">
          <div className="stat-card__top">
            <span className="stat-card__icon tint-teal">
              <CheckCircle2 size={21} />
            </span>
          </div>
          <div className="stat-card__value num">{money(totals.paid)}</div>
          <div className="stat-card__label">پرداخت‌شده</div>
          <div className="stat-card__hint">مبالغ تسویه‌شده</div>
        </div>
        <div className="card stat-card">
          <div className="stat-card__top">
            <span className="stat-card__icon tint-amber">
              <Clock3 size={21} />
            </span>
          </div>
          <div className="stat-card__value num">{money(totals.remaining)}</div>
          <div className="stat-card__label">مانده قابل پرداخت</div>
          <div className="stat-card__hint">پیگیری از دفتر مدرسه</div>
        </div>
      </section>

      <Card title="صورتحساب‌ها" subtitle="جزئیات شهریه و سررسیدها">
        <DataTable
          columns={columns}
          rows={bills}
          rowKey={(bill) => bill.id}
          loading={loading}
          emptyTitle="صورتحسابی صادر نشده"
        />
        <div className="notice" style={{ marginTop: 14 }}>
          <span className="notice__icon">
            <Info size={16} />
          </span>
          <p className="notice__text">
            پرداخت شهریه در این نسخه از طریق دفتر مدرسه انجام می‌شود. پس از ثبت پرداخت توسط مدیر، وضعیت
            صورتحساب به‌صورت خودکار به‌روزرسانی خواهد شد.
          </p>
        </div>
      </Card>
    </div>
  );
}
