import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarPlus, Radio, Trash2, Video } from "lucide-react";
import { Card } from "../components/ui/Card";
import { DataTable, type Column } from "../components/ui/DataTable";
import { Field, Select, TextInput } from "../components/ui/Field";
import { Modal } from "../components/ui/Modal";
import { PageHeader } from "../components/ui/PageHeader";
import { StatusBadge } from "../components/ui/StatusBadge";
import { confirmDialog } from "../components/ui/Confirm";
import { useToast } from "../components/ui/Toast";
import { api } from "../lib/api";
import { errorMessage, useApi } from "../lib/useApi";
import { faDate, faNumber } from "../lib/format";
import type { LiveSessionRow } from "../types";

function localDateTime(offsetMinutes = 60) {
  const date = new Date(Date.now() + offsetMinutes * 60000);
  date.setSeconds(0, 0);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function LivePage({ canManage, basePath }: { canManage: boolean; basePath: string }) {
  const toast = useToast();
  const navigate = useNavigate();
  const sessions = useApi(() => api.live.list(), []);
  const classes = useApi(() => api.classes.list(), []);
  const subjects = useApi(() => api.subjects.list(), []);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    class_id: null as number | null,
    subject_id: null as number | null,
    starts_at: localDateTime(),
    duration_minutes: 45,
  });

  const openCreate = () => {
    setForm({
      title: "",
      class_id: classes.data?.[0]?.id ?? null,
      subject_id: null,
      starts_at: localDateTime(),
      duration_minutes: 45,
    });
    setFormOpen(true);
  };

  const submit = async () => {
    if (!form.title.trim()) {
      toast("عنوان جلسه را وارد کنید.", "error");
      return;
    }
    setSaving(true);
    try {
      await api.live.create({
        title: form.title,
        class_id: form.class_id,
        subject_id: form.subject_id,
        starts_at: new Date(form.starts_at).toISOString(),
        duration_minutes: form.duration_minutes,
      });
      toast("جلسه کلاس آنلاین برنامه‌ریزی شد.");
      setFormOpen(false);
      sessions.reload();
    } catch (error) {
      toast(errorMessage(error, "برنامه‌ریزی جلسه انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: LiveSessionRow) => {
    const ok = await confirmDialog(`جلسه «${row.title}» لغو شود؟`);
    if (!ok) return;
    try {
      await api.live.remove(row.id);
      toast("جلسه لغو شد.");
      sessions.reload();
    } catch (error) {
      toast(errorMessage(error, "لغو جلسه انجام نشد."), "error");
    }
  };

  const columns: Column<LiveSessionRow>[] = [
    {
      key: "title",
      header: "جلسه",
      render: (row) => (
        <div className="stacked">
          <strong>{row.title}</strong>
          <small className="muted">
            {row.subject_name} • {row.class_name} • {row.teacher_name}
          </small>
        </div>
      ),
    },
    { key: "starts", header: "زمان", width: "190px", render: (row) => `${faDate(row.starts_at)} • ${faNumber(row.duration_minutes)} دقیقه` },
    { key: "status", header: "وضعیت", width: "130px", render: (row) => <StatusBadge status={row.status} /> },
    {
      key: "code",
      header: "کد ورود",
      width: "110px",
      render: (row) => <span className="code-pill ltr">{row.join_code}</span>,
    },
    {
      key: "actions",
      header: "",
      align: "end",
      width: canManage ? "170px" : "110px",
      render: (row) => (
        <div className="table__actions">
          <button className="btn btn--primary btn--xs" onClick={() => navigate(`${basePath}/${row.id}`)} type="button">
            <Video size={13} />
            ورود به کلاس
          </button>
          {canManage && (
            <button className="btn btn--ghost btn--xs" onClick={() => remove(row)} type="button" aria-label="لغو">
              <Trash2 size={13} />
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="کلاس آنلاین"
        subtitle="جلسات زنده، حضور و ارتباط تصویری با کلاس"
        actions={
          canManage ? (
            <button className="btn btn--primary" onClick={openCreate} type="button">
              <CalendarPlus size={16} />
              جلسه جدید
            </button>
          ) : undefined
        }
      />

      <Card
        title="جلسات کلاس"
        subtitle="برای ورود به کلاس، روی دکمه ورود بزنید"
        action={
          <span className="badge badge--accent">
            <Radio size={12} />
            نسخه نمایشی
          </span>
        }
      >
        <DataTable
          columns={columns}
          rows={sessions.data ?? []}
          rowKey={(row) => row.id}
          loading={sessions.loading}
          emptyTitle="جلسه‌ای برنامه‌ریزی نشده"
          emptyText={canManage ? "اولین جلسه کلاس آنلاین را بسازید." : "معلم هنوز جلسه‌ای برنامه‌ریزی نکرده است."}
        />
      </Card>

      <Modal
        open={formOpen}
        title="برنامه‌ریزی کلاس آنلاین"
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <button className="btn btn--ghost" onClick={() => setFormOpen(false)} type="button">
              انصراف
            </button>
            <button className="btn btn--primary" onClick={submit} disabled={saving} type="button">
              {saving ? "در حال ذخیره…" : "ایجاد جلسه"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="عنوان جلسه" className="span-full">
            <TextInput
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="مثال: حل تمرین فصل سوم ریاضی"
            />
          </Field>
          <Field label="کلاس">
            <Select
              value={form.class_id ?? ""}
              onChange={(event) => setForm({ ...form, class_id: event.target.value ? Number(event.target.value) : null })}
            >
              <option value="">همه کلاس‌ها</option>
              {(classes.data ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="درس">
            <Select
              value={form.subject_id ?? ""}
              onChange={(event) => setForm({ ...form, subject_id: event.target.value ? Number(event.target.value) : null })}
            >
              <option value="">بدون درس</option>
              {(subjects.data ?? [])
                .filter((item) => (form.class_id ? item.class_id === form.class_id : true))
                .map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="زمان شروع">
            <TextInput
              type="datetime-local"
              value={form.starts_at}
              onChange={(event) => setForm({ ...form, starts_at: event.target.value })}
            />
          </Field>
          <Field label="مدت (دقیقه)">
            <TextInput
              type="number"
              min={10}
              max={180}
              step={5}
              value={form.duration_minutes}
              onChange={(event) => setForm({ ...form, duration_minutes: Number(event.target.value) })}
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
