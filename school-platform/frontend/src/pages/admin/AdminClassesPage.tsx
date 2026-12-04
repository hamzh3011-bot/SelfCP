import { useState } from "react";
import { Eye, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { Field, Select, TextInput } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { PageHeader } from "../../components/ui/PageHeader";
import { confirmDialog } from "../../components/ui/Confirm";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../lib/api";
import { errorMessage, useApi } from "../../lib/useApi";
import { faNumber, faPercent, faScore, toPersianDigits } from "../../lib/format";
import type { ClassRow, Student } from "../../types";

const EMPTY = { name: "", grade: 7, capacity: 30, homeroom_teacher_id: null as number | null };

export function AdminClassesPage() {
  const toast = useToast();
  const [editing, setEditing] = useState<ClassRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState<ClassRow | null>(null);
  const [members, setMembers] = useState<Student[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);

  const list = useApi(() => api.classes.list(), []);
  const teachers = useApi(() => api.teachers.list(), []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setFormOpen(true);
  };

  const openEdit = (row: ClassRow) => {
    setEditing(row);
    setForm({
      name: row.name,
      grade: row.grade,
      capacity: row.capacity,
      homeroom_teacher_id: row.homeroom_teacher_id,
    });
    setFormOpen(true);
  };

  const submit = async () => {
    if (!form.name.trim()) {
      toast("نام کلاس را وارد کنید.", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.classes.update(editing.id, form);
        toast("اطلاعات کلاس به‌روزرسانی شد.");
      } else {
        await api.classes.create(form);
        toast("کلاس جدید ایجاد شد.");
      }
      setFormOpen(false);
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "ثبت کلاس انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  const archive = async (row: ClassRow) => {
    const ok = await confirmDialog(`کلاس «${row.name}» بایگانی شود؟`);
    if (!ok) return;
    try {
      await api.classes.remove(row.id);
      toast("کلاس بایگانی شد.");
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "بایگانی انجام نشد."), "error");
    }
  };

  const openMembers = async (row: ClassRow) => {
    setViewing(row);
    setMembersLoading(true);
    try {
      setMembers(await api.classes.students(row.id));
    } catch (error) {
      toast(errorMessage(error, "دریافت فهرست دانش‌آموزان انجام نشد."), "error");
    } finally {
      setMembersLoading(false);
    }
  };

  const columns: Column<ClassRow>[] = [
    { key: "name", header: "کلاس", render: (row) => <strong>{row.name}</strong> },
    {
      key: "grade",
      header: "پایه",
      width: "90px",
      render: (row) => ({ 7: "هفتم", 8: "هشتم", 9: "نهم" }[row.grade] ?? row.grade),
    },
    {
      key: "capacity",
      header: "ظرفیت",
      width: "170px",
      render: (row) => (
        <div className="rate-cell">
          <div className="track">
            <div
              className={`track__fill ${row.student_count >= row.capacity ? "" : "track__fill--accent"}`}
              style={{ width: `${Math.min(100, (row.student_count / Math.max(row.capacity, 1)) * 100)}%` }}
            />
          </div>
          <span>
            {faNumber(row.student_count)}/{faNumber(row.capacity)}
          </span>
        </div>
      ),
    },
    { key: "teacher", header: "مربی", render: (row) => row.homeroom_teacher_name },
    { key: "year", header: "سال تحصیلی", width: "130px", render: (row) => row.academic_year },
    {
      key: "actions",
      header: "عملیات",
      align: "end",
      width: "190px",
      render: (row) => (
        <div className="table__actions">
          <button className="btn btn--soft btn--xs" onClick={() => openMembers(row)} type="button">
            <Users size={13} />
            دانش‌آموزان
          </button>
          <button className="btn btn--ghost btn--xs" onClick={() => openEdit(row)} type="button" aria-label="ویرایش">
            <Pencil size={13} />
          </button>
          <button className="btn btn--ghost btn--xs" onClick={() => archive(row)} type="button" aria-label="بایگانی">
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="کلاس‌ها"
        subtitle="ایجاد کلاس، ظرفیت و مربی هر کلاس"
        badge={`${faNumber(list.data?.length ?? 0)} کلاس`}
        actions={
          <button className="btn btn--primary" onClick={openCreate} type="button">
            <Plus size={16} />
            کلاس جدید
          </button>
        }
      />

      <Card bodyClassName="card__body--tight">
        <DataTable
          columns={columns}
          rows={list.data ?? []}
          rowKey={(row) => row.id}
          loading={list.loading}
          emptyTitle="کلاسی ثبت نشده"
        />
      </Card>

      <Modal
        open={formOpen}
        title={editing ? "ویرایش کلاس" : "ایجاد کلاس جدید"}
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
          <Field label="نام کلاس">
            <TextInput
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="مثال: هفتم الف"
            />
          </Field>
          <Field label="پایه">
            <Select value={form.grade} onChange={(event) => setForm({ ...form, grade: Number(event.target.value) })}>
              <option value={7}>هفتم</option>
              <option value={8}>هشتم</option>
              <option value={9}>نهم</option>
            </Select>
          </Field>
          <Field label="ظرفیت">
            <TextInput
              type="number"
              min={1}
              max={60}
              value={form.capacity}
              onChange={(event) => setForm({ ...form, capacity: Number(event.target.value) })}
            />
          </Field>
          <Field label="مربی / مسئول کلاس">
            <Select
              value={form.homeroom_teacher_id ?? ""}
              onChange={(event) =>
                setForm({ ...form, homeroom_teacher_id: event.target.value ? Number(event.target.value) : null })
              }
            >
              <option value="">تعیین نشده</option>
              {(teachers.data ?? []).map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.full_name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Modal>

      <Modal
        open={viewing !== null}
        title={`دانش‌آموزان ${viewing?.name ?? ""}`}
        subtitle={`${faNumber(members.length)} دانش‌آموز`}
        onClose={() => setViewing(null)}
        size="lg"
        footer={
          <button className="btn btn--primary" onClick={() => setViewing(null)} type="button">
            بستن
          </button>
        }
      >
        {membersLoading ? (
          <div className="table__state">
            <span className="spinner" />
            در حال دریافت…
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>دانش‌آموز</th>
                  <th>کد</th>
                  <th>معدل</th>
                  <th>حضور</th>
                </tr>
              </thead>
              <tbody>
                {members.map((student) => (
                  <tr key={student.id}>
                    <td className="strong">{student.full_name}</td>
                    <td>{toPersianDigits(student.student_code)}</td>
                    <td>{faScore(student.average)}</td>
                    <td>{faPercent(student.attendance_rate)}</td>
                  </tr>
                ))}
                {members.length === 0 && (
                  <tr>
                    <td colSpan={4}>
                      <div className="table__state">
                        <Eye size={20} />
                        دانش‌آموزی در این کلاس نیست.
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
