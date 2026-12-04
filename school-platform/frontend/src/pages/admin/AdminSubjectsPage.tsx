import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { Field, Select, TextInput } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { PageHeader } from "../../components/ui/PageHeader";
import { confirmDialog } from "../../components/ui/Confirm";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../lib/api";
import { errorMessage, useApi } from "../../lib/useApi";
import { faNumber } from "../../lib/format";
import type { SubjectRow } from "../../types";

interface FormState {
  name: string;
  grade: number;
  class_id: number | null;
  teacher_id: number | null;
  weekly_hours: number;
}

const EMPTY: FormState = { name: "", grade: 7, class_id: null, teacher_id: null, weekly_hours: 2 };

export function AdminSubjectsPage() {
  const toast = useToast();
  const [grade, setGrade] = useState<number | null>(null);
  const [classId, setClassId] = useState<number | null>(null);
  const [editing, setEditing] = useState<SubjectRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);

  const classes = useApi(() => api.classes.list(), []);
  const teachers = useApi(() => api.teachers.list(), []);
  const list = useApi(() => api.subjects.list({ grade, class_id: classId }), [grade, classId]);

  const classOptions = useMemo(
    () => (classes.data ?? []).filter((item) => (grade ? item.grade === grade : true)),
    [classes.data, grade]
  );

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, grade: grade ?? 7, class_id: classOptions[0]?.id ?? null });
    setFormOpen(true);
  };

  const openEdit = (row: SubjectRow) => {
    setEditing(row);
    setForm({
      name: row.name,
      grade: row.grade,
      class_id: row.class_id,
      teacher_id: row.teacher_id,
      weekly_hours: row.weekly_hours,
    });
    setFormOpen(true);
  };

  const submit = async () => {
    if (!form.name.trim()) {
      toast("نام درس را وارد کنید.", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.subjects.update(editing.id, {
          name: form.name,
          class_id: form.class_id,
          teacher_id: form.teacher_id,
          weekly_hours: form.weekly_hours,
        });
        toast("اطلاعات درس به‌روزرسانی شد.");
      } else {
        await api.subjects.create(form);
        toast("درس جدید تعریف شد.");
      }
      setFormOpen(false);
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "ثبت درس انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: SubjectRow) => {
    const ok = await confirmDialog(`درس «${row.name}» حذف شود؟`);
    if (!ok) return;
    try {
      await api.subjects.remove(row.id);
      toast("درس حذف شد.");
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "حذف انجام نشد."), "error");
    }
  };

  const columns: Column<SubjectRow>[] = [
    { key: "name", header: "درس", render: (row) => <strong>{row.name}</strong> },
    {
      key: "grade",
      header: "پایه",
      width: "90px",
      render: (row) => ({ 7: "هفتم", 8: "هشتم", 9: "نهم" }[row.grade] ?? row.grade),
    },
    { key: "class", header: "کلاس", width: "140px", render: (row) => row.class_name },
    { key: "teacher", header: "دبیر", render: (row) => row.teacher_name },
    { key: "hours", header: "ساعت هفتگی", width: "110px", align: "center", render: (row) => faNumber(row.weekly_hours) },
    {
      key: "actions",
      header: "عملیات",
      align: "end",
      width: "120px",
      render: (row) => (
        <div className="table__actions">
          <button className="btn btn--ghost btn--xs" onClick={() => openEdit(row)} type="button" aria-label="ویرایش">
            <Pencil size={13} />
          </button>
          <button className="btn btn--ghost btn--xs" onClick={() => remove(row)} type="button" aria-label="حذف">
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="دروس"
        subtitle="تعریف درس، تخصیص دبیر و ساعت هفتگی"
        badge={`${faNumber(list.data?.length ?? 0)} درس`}
        actions={
          <button className="btn btn--primary" onClick={openCreate} type="button">
            <Plus size={16} />
            درس جدید
          </button>
        }
      />

      <Card bodyClassName="card__body--tight">
        <div className="toolbar">
          <Field label="پایه">
            <Select value={grade ?? ""} onChange={(event) => setGrade(event.target.value ? Number(event.target.value) : null)}>
              <option value="">همه پایه‌ها</option>
              <option value={7}>هفتم</option>
              <option value={8}>هشتم</option>
              <option value={9}>نهم</option>
            </Select>
          </Field>
          <Field label="کلاس">
            <Select value={classId ?? ""} onChange={(event) => setClassId(event.target.value ? Number(event.target.value) : null)}>
              <option value="">همه کلاس‌ها</option>
              {classOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <DataTable
          columns={columns}
          rows={list.data ?? []}
          rowKey={(row) => row.id}
          loading={list.loading}
          emptyTitle="درسی ثبت نشده"
        />
      </Card>

      <Modal
        open={formOpen}
        title={editing ? "ویرایش درس" : "تعریف درس جدید"}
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
          <Field label="نام درس" className="span-full">
            <TextInput
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="مثال: ریاضی"
            />
          </Field>
          <Field label="کلاس">
            <Select
              value={form.class_id ?? ""}
              onChange={(event) => {
                const value = event.target.value ? Number(event.target.value) : null;
                const cls = classOptions.find((item) => item.id === value);
                setForm({ ...form, class_id: value, grade: cls?.grade ?? form.grade });
              }}
            >
              <option value="">همه کلاس‌ها</option>
              {classOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="دبیر">
            <Select
              value={form.teacher_id ?? ""}
              onChange={(event) => setForm({ ...form, teacher_id: event.target.value ? Number(event.target.value) : null })}
            >
              <option value="">تعیین نشده</option>
              {(teachers.data ?? []).map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.full_name} {teacher.specialty ? `• ${teacher.specialty}` : ""}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="ساعت در هفته">
            <TextInput
              type="number"
              min={1}
              max={8}
              value={form.weekly_hours}
              onChange={(event) => setForm({ ...form, weekly_hours: Number(event.target.value) })}
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
