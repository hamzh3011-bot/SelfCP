import { useMemo, useState } from "react";
import { BadgeDollarSign, CheckCircle2, Plus, Wallet } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { Field, Select, TextInput } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatCard } from "../../components/ui/StatCard";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../lib/api";
import { errorMessage, useApi } from "../../lib/useApi";
import { faNumber, faShortDate } from "../../lib/format";
import type { TuitionRow } from "../../types";

function money(value: number) {
  return `${faNumber(value)} تومان`;
}

export function AdminTuitionPage() {
  const toast = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    student_id: 0,
    title: "شهریه سال تحصیلی",
    amount: 5000000,
    due_date: new Date().toISOString().slice(0, 10),
  });
  const [saving, setSaving] = useState(false);
  const list = useApi(() => api.tuition.list(), []);
  const students = useApi(() => api.students.list(), []);

  const totals = useMemo(() => {
    const rows = list.data ?? [];
    return {
      total: rows.reduce((sum, row) => sum + row.amount, 0),
      paid: rows.reduce((sum, row) => sum + row.paid_amount, 0),
      remaining: rows.reduce((sum, row) => sum + row.remaining, 0),
      overdue: rows.filter((row) => row.status === "معوق").length,
    };
  }, [list.data]);

  const openCreate = () => {
    setForm({
      student_id: students.data?.[0]?.id ?? 0,
      title: "شهریه سال تحصیلی",
      amount: 5000000,
      due_date: new Date().toISOString().slice(0, 10),
    });
    setFormOpen(true);
  };

  const submit = async () => {
    if (!form.student_id) {
      toast("دانش‌آموز را انتخاب کنید.", "error");
      return;
    }
    setSaving(true);
    try {
      await api.tuition.create(form);
      toast("صورتحساب شهریه صادر شد.");
      setFormOpen(false);
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "صدور صورتحساب انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  const pay = async (row: TuitionRow) => {
    try {
      await api.tuition.pay(row.id);
      toast("پرداخت ثبت شد.");
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "ثبت پرداخت انجام نشد."), "error");
    }
  };

  const columns: Column<TuitionRow>[] = [
    {
      key: "student",
      header: "دانش‌آموز",
      render: (row) => (
        <div className="stacked">
          <strong>{row.student_name}</strong>
          <small className="muted">{row.class_name}</small>
        </div>
      ),
    },
    { key: "title", header: "عنوان", render: (row) => row.title },
    { key: "amount", header: "مبلغ", width: "150px", render: (row) => money(row.amount) },
    { key: "remaining", header: "مانده", width: "150px", render: (row) => money(row.remaining) },
    { key: "due", header: "سررسید", width: "130px", render: (row) => faShortDate(row.due_date) },
    { key: "status", header: "وضعیت", width: "130px", render: (row) => <StatusBadge status={row.status} /> },
    {
      key: "actions",
      header: "",
      align: "end",
      width: "110px",
      render: (row) =>
        row.remaining > 0 ? (
          <button className="btn btn--soft btn--xs" onClick={() => pay(row)} type="button">
            <CheckCircle2 size={13} />
            ثبت پرداخت
          </button>
        ) : (
          <span className="muted small">تسویه شده</span>
        ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="شهریه"
        subtitle="صدور صورتحساب و پیگیری پرداخت خانواده‌ها"
        actions={
          <button className="btn btn--primary" onClick={openCreate} type="button">
            <Plus size={16} />
            صورتحساب جدید
          </button>
        }
      />

      <section className="stat-grid">
        <StatCard label="کل صورتحساب‌ها" value={money(totals.total)} hint="مجموع مبالغ صادرشده" icon={Wallet} tint="blue" />
        <StatCard label="دریافت‌شده" value={money(totals.paid)} hint="پرداخت‌های ثبت‌شده" icon={BadgeDollarSign} tint="teal" />
        <StatCard label="مانده مطالبات" value={money(totals.remaining)} hint="قابل پیگیری از خانواده‌ها" icon={Wallet} tint="amber" />
        <StatCard label="صورتحساب معوق" value={faNumber(totals.overdue)} hint="سررسید گذشته" icon={BadgeDollarSign} tint="violet" />
      </section>

      <Card bodyClassName="card__body--tight">
        <DataTable
          columns={columns}
          rows={list.data ?? []}
          rowKey={(row) => row.id}
          loading={list.loading}
          emptyTitle="صورتحسابی صادر نشده"
        />
      </Card>

      <Modal
        open={formOpen}
        title="صدور صورتحساب شهریه"
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <button className="btn btn--ghost" onClick={() => setFormOpen(false)} type="button">
              انصراف
            </button>
            <button className="btn btn--primary" onClick={submit} disabled={saving} type="button">
              {saving ? "در حال ذخیره…" : "صدور صورتحساب"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="دانش‌آموز" className="span-full">
            <Select
              value={form.student_id}
              onChange={(event) => setForm({ ...form, student_id: Number(event.target.value) })}
            >
              {(students.data ?? []).map((student) => (
                <option key={student.id} value={student.id}>
                  {student.full_name} • {student.class_name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="عنوان" className="span-full">
            <TextInput value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </Field>
          <Field label="مبلغ (تومان)">
            <TextInput
              type="number"
              min={0}
              step={100000}
              value={form.amount}
              onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })}
            />
          </Field>
          <Field label="سررسید">
            <TextInput
              type="date"
              value={form.due_date}
              onChange={(event) => setForm({ ...form, due_date: event.target.value })}
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
