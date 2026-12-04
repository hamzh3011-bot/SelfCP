import { useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { Field, TextInput } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { PageHeader } from "../../components/ui/PageHeader";
import { confirmDialog } from "../../components/ui/Confirm";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../lib/api";
import { errorMessage, useApi } from "../../lib/useApi";
import { faNumber, toPersianDigits } from "../../lib/format";
import type { TeacherRow } from "../../types";

const EMPTY = { full_name: "", specialty: "", phone: "" };

export function AdminTeachersPage() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<TeacherRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const list = useApi(() => api.teachers.list(), []);

  const rows = useMemo(() => {
    const value = search.trim();
    if (!value) return list.data ?? [];
    return (list.data ?? []).filter((teacher) =>
      [teacher.full_name, teacher.specialty, teacher.phone].some((field) => field.includes(value))
    );
  }, [list.data, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setFormOpen(true);
  };

  const openEdit = (teacher: TeacherRow) => {
    setEditing(teacher);
    setForm({ full_name: teacher.full_name, specialty: teacher.specialty, phone: teacher.phone });
    setFormOpen(true);
  };

  const submit = async () => {
    if (!form.full_name.trim()) {
      toast("نام معلم را وارد کنید.", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.teachers.update(editing.id, form);
        toast("اطلاعات معلم به‌روزرسانی شد.");
      } else {
        await api.teachers.create(form);
        toast("معلم جدید به کادر آموزشی اضافه شد.");
      }
      setFormOpen(false);
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "ثبت معلم انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  const archive = async (teacher: TeacherRow) => {
    const ok = await confirmDialog(`پرونده «${teacher.full_name}» بایگانی شود؟`);
    if (!ok) return;
    try {
      await api.teachers.remove(teacher.id);
      toast("پرونده معلم بایگانی شد.");
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "بایگانی انجام نشد."), "error");
    }
  };

  const columns: Column<TeacherRow>[] = [
    {
      key: "name",
      header: "معلم",
      render: (teacher) => (
        <div className="cell-user">
          <span className="avatar avatar--sm">{teacher.full_name.slice(0, 1)}</span>
          <div>
            <strong>{teacher.full_name}</strong>
            <span>{teacher.specialty || "بدون تخصص ثبت‌شده"}</span>
          </div>
        </div>
      ),
    },
    {
      key: "phone",
      header: "شماره تماس",
      width: "150px",
      render: (teacher) => <span className="ltr">{toPersianDigits(teacher.phone) || "—"}</span>,
    },
    { key: "subjects", header: "دروس", width: "90px", align: "center", render: (teacher) => faNumber(teacher.subject_count) },
    { key: "classes", header: "کلاس‌ها", width: "90px", align: "center", render: (teacher) => faNumber(teacher.class_count) },
    { key: "hours", header: "ساعت هفتگی", width: "110px", align: "center", render: (teacher) => faNumber(teacher.weekly_hours) },
    {
      key: "actions",
      header: "عملیات",
      align: "end",
      width: "130px",
      render: (teacher) => (
        <div className="table__actions">
          <button className="btn btn--ghost btn--xs" onClick={() => openEdit(teacher)} type="button" aria-label="ویرایش">
            <Pencil size={13} />
          </button>
          <button className="btn btn--ghost btn--xs" onClick={() => archive(teacher)} type="button" aria-label="بایگانی">
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="کادر آموزشی"
        subtitle="مدیریت معلمان، تخصص و بار آموزشی"
        badge={`${faNumber(rows.length)} معلم`}
        actions={
          <button className="btn btn--primary" onClick={openCreate} type="button">
            <Plus size={16} />
            معلم جدید
          </button>
        }
      />

      <Card bodyClassName="card__body--tight">
        <div className="toolbar">
          <div className="search">
            <Search size={15} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="جست‌وجوی نام یا تخصص…"
              aria-label="جست‌وجوی معلم"
            />
          </div>
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(teacher) => teacher.id}
          loading={list.loading}
          emptyTitle="معلمی ثبت نشده"
          emptyText="با دکمه «معلم جدید» کادر آموزشی را تکمیل کنید."
        />
      </Card>

      <Modal
        open={formOpen}
        title={editing ? "ویرایش اطلاعات معلم" : "افزودن معلم جدید"}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <button className="btn btn--ghost" onClick={() => setFormOpen(false)} type="button">
              انصراف
            </button>
            <button className="btn btn--primary" onClick={submit} disabled={saving} type="button">
              {saving ? "در حال ذخیره…" : "ذخیره"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="نام و نام خانوادگی" className="span-full">
            <TextInput value={form.full_name} onChange={(event) => setForm({ ...form, full_name: event.target.value })} />
          </Field>
          <Field label="تخصص">
            <TextInput
              value={form.specialty}
              onChange={(event) => setForm({ ...form, specialty: event.target.value })}
              placeholder="مثال: ریاضی"
            />
          </Field>
          <Field label="شماره تماس">
            <TextInput
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
              className="ltr"
              inputMode="tel"
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
