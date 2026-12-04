import { useState } from "react";
import { BellRing, Pencil, Pin, Plus, Trash2 } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { Field, Select, TextInput, Textarea } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { PageHeader } from "../../components/ui/PageHeader";
import { confirmDialog } from "../../components/ui/Confirm";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../lib/api";
import { errorMessage, useApi } from "../../lib/useApi";
import { faNumber, faRelative } from "../../lib/format";
import type { Announcement } from "../../types";

const AUDIENCES = ["همه", "دانش‌آموزان", "والدین", "معلمان"];

export function AdminAnnouncementsPage() {
  const toast = useToast();
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({ title: "", body: "", audience: "همه", pinned: false });
  const [saving, setSaving] = useState(false);
  const list = useApi(() => api.announcements.list(), []);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: "", body: "", audience: "همه", pinned: false });
    setFormOpen(true);
  };

  const openEdit = (item: Announcement) => {
    setEditing(item);
    setForm({ title: item.title, body: item.body, audience: item.audience, pinned: item.pinned });
    setFormOpen(true);
  };

  const submit = async () => {
    if (!form.title.trim() || !form.body.trim()) {
      toast("عنوان و متن اطلاعیه را وارد کنید.", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.announcements.update(editing.id, form);
        toast("اطلاعیه به‌روزرسانی شد.");
      } else {
        await api.announcements.create(form);
        toast("اطلاعیه منتشر شد.");
      }
      setFormOpen(false);
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "ثبت اطلاعیه انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  const togglePin = async (item: Announcement) => {
    try {
      await api.announcements.update(item.id, { pinned: !item.pinned });
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "تغییر وضعیت سنجاق انجام نشد."), "error");
    }
  };

  const remove = async (item: Announcement) => {
    const ok = await confirmDialog(`اطلاعیه «${item.title}» حذف شود؟`);
    if (!ok) return;
    try {
      await api.announcements.remove(item.id);
      toast("اطلاعیه حذف شد.");
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "حذف انجام نشد."), "error");
    }
  };

  const columns: Column<Announcement>[] = [
    {
      key: "title",
      header: "عنوان",
      render: (item) => (
        <div className="stacked">
          <strong>
            {item.pinned && <Pin size={12} className="pin-icon" />}
            {item.title}
          </strong>
          <small className="muted">{item.body.slice(0, 70)}…</small>
        </div>
      ),
    },
    { key: "audience", header: "مخاطب", width: "110px", render: (item) => <span className="badge">{item.audience}</span> },
    { key: "author", header: "نویسنده", width: "140px", render: (item) => item.author },
    { key: "date", header: "انتشار", width: "130px", render: (item) => faRelative(item.created_at) },
    {
      key: "actions",
      header: "عملیات",
      align: "end",
      width: "180px",
      render: (item) => (
        <div className="table__actions">
          <button className="btn btn--ghost btn--xs" onClick={() => togglePin(item)} type="button" aria-label="سنجاق">
            <Pin size={13} />
          </button>
          <button className="btn btn--ghost btn--xs" onClick={() => openEdit(item)} type="button" aria-label="ویرایش">
            <Pencil size={13} />
          </button>
          <button className="btn btn--ghost btn--xs" onClick={() => remove(item)} type="button" aria-label="حذف">
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="اطلاعیه‌ها"
        subtitle="انتشار اطلاعیه برای دانش‌آموزان، والدین و معلمان"
        badge={`${faNumber(list.data?.length ?? 0)} اطلاعیه`}
        actions={
          <button className="btn btn--primary" onClick={openCreate} type="button">
            <Plus size={16} />
            اطلاعیه جدید
          </button>
        }
      />

      <Card bodyClassName="card__body--tight">
        <DataTable
          columns={columns}
          rows={list.data ?? []}
          rowKey={(item) => item.id}
          loading={list.loading}
          emptyTitle="اطلاعیه‌ای منتشر نشده"
          emptyText="اولین اطلاعیه مدرسه را منتشر کنید."
        />
      </Card>

      <Modal
        open={formOpen}
        title={editing ? "ویرایش اطلاعیه" : "انتشار اطلاعیه جدید"}
        onClose={() => setFormOpen(false)}
        size="lg"
        footer={
          <>
            <button className="btn btn--ghost" onClick={() => setFormOpen(false)} type="button">
              انصراف
            </button>
            <button className="btn btn--primary" onClick={submit} disabled={saving} type="button">
              <BellRing size={15} />
              {saving ? "در حال انتشار…" : "انتشار"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="عنوان" className="span-full">
            <TextInput value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
          </Field>
          <Field label="مخاطب">
            <Select value={form.audience} onChange={(event) => setForm({ ...form, audience: event.target.value })}>
              {AUDIENCES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="سنجاق در بالای فهرست">
            <Select
              value={form.pinned ? "1" : "0"}
              onChange={(event) => setForm({ ...form, pinned: event.target.value === "1" })}
            >
              <option value="0">خیر</option>
              <option value="1">بله</option>
            </Select>
          </Field>
          <Field label="متن اطلاعیه" className="span-full">
            <Textarea
              rows={6}
              value={form.body}
              onChange={(event) => setForm({ ...form, body: event.target.value })}
              placeholder="متن کامل اطلاعیه…"
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
