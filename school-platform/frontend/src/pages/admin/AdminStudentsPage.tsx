import { useEffect, useMemo, useState } from "react";
import { FileBarChart, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { Field, Select, TextInput } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { PageHeader } from "../../components/ui/PageHeader";
import { confirmDialog } from "../../components/ui/Confirm";
import { useToast } from "../../components/ui/Toast";
import { ReportCardView } from "../../components/ReportCardView";
import { api } from "../../lib/api";
import { errorMessage, useApi } from "../../lib/useApi";
import { faNumber, faPercent, faScore, toPersianDigits } from "../../lib/format";
import type { ReportCard, Student, StudentInput } from "../../types";

const EMPTY: StudentInput = {
  first_name: "",
  last_name: "",
  grade: 7,
  class_id: null,
  student_code: "",
  father_name: "",
  father_phone: "",
  mother_name: "",
  mother_phone: "",
};

export function AdminStudentsPage() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [grade, setGrade] = useState<number | null>(null);
  const [classId, setClassId] = useState<number | null>(null);
  const [editing, setEditing] = useState<Student | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<StudentInput>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [report, setReport] = useState<ReportCard | null>(null);

  const classes = useApi(() => api.classes.list(), []);
  const list = useApi(() => api.students.list({ grade, class_id: classId }), [grade, classId]);

  const rows = useMemo(() => {
    const value = search.trim();
    if (!value) return list.data ?? [];
    return (list.data ?? []).filter((student) =>
      [student.full_name, student.student_code, student.father_phone, student.mother_phone, student.class_name].some(
        (field) => field.includes(value)
      )
    );
  }, [list.data, search]);

  const classOptions = useMemo(
    () => (classes.data ?? []).filter((item) => (grade ? item.grade === grade : true)),
    [classes.data, grade]
  );

  useEffect(() => {
    if (classId && !classOptions.some((item) => item.id === classId)) setClassId(null);
  }, [classOptions, classId]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY, class_id: classOptions[0]?.id ?? null, grade: classOptions[0]?.grade ?? 7 });
    setFormOpen(true);
  };

  const openEdit = (student: Student) => {
    setEditing(student);
    setForm({
      first_name: student.first_name,
      last_name: student.last_name,
      grade: student.grade,
      class_id: student.class_id,
      student_code: student.student_code,
      father_name: student.father_name,
      father_phone: student.father_phone,
      mother_name: student.mother_name,
      mother_phone: student.mother_phone,
    });
    setFormOpen(true);
  };

  const submit = async () => {
    if (!form.first_name.trim() || !form.last_name.trim()) {
      toast("نام و نام خانوادگی را وارد کنید.", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.students.update(editing.id, form);
        toast("پرونده دانش‌آموز به‌روزرسانی شد.");
      } else {
        await api.students.create(form);
        toast("دانش‌آموز جدید ثبت‌نام شد.");
      }
      setFormOpen(false);
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "ثبت دانش‌آموز انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  const archive = async (student: Student) => {
    const ok = await confirmDialog(`پرونده «${student.full_name}» بایگانی شود؟`);
    if (!ok) return;
    try {
      await api.students.remove(student.id);
      toast("پرونده بایگانی شد.");
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "بایگانی انجام نشد."), "error");
    }
  };

  const openReport = async (student: Student) => {
    try {
      setReport(await api.grades.report(student.id));
    } catch (error) {
      toast(errorMessage(error, "دریافت کارنامه انجام نشد."), "error");
    }
  };

  const columns: Column<Student>[] = [
    {
      key: "name",
      header: "دانش‌آموز",
      render: (student) => (
        <div className="cell-user">
          <span className="avatar avatar--sm">{student.first_name.slice(0, 1)}</span>
          <div>
            <strong>{student.full_name}</strong>
            <span>کد {toPersianDigits(student.student_code)}</span>
          </div>
        </div>
      ),
    },
    { key: "class", header: "کلاس", width: "130px", render: (student) => student.class_name },
    {
      key: "average",
      header: "معدل",
      width: "90px",
      align: "center",
      render: (student) => <span className="score is-high">{faScore(student.average)}</span>,
    },
    {
      key: "attendance",
      header: "حضور",
      width: "90px",
      align: "center",
      render: (student) => faPercent(student.attendance_rate),
    },
    {
      key: "parent",
      header: "ولی",
      render: (student) => (
        <div className="stacked">
          <span>{student.father_name || "—"}</span>
          <small className="ltr">{toPersianDigits(student.father_phone)}</small>
        </div>
      ),
    },
    {
      key: "actions",
      header: "عملیات",
      align: "end",
      width: "200px",
      render: (student) => (
        <div className="table__actions">
          <button className="btn btn--ghost btn--xs" onClick={() => openReport(student)} type="button" aria-label="کارنامه">
            <FileBarChart size={13} />
          </button>
          <button className="btn btn--ghost btn--xs" onClick={() => openEdit(student)} type="button" aria-label="ویرایش">
            <Pencil size={13} />
          </button>
          <button className="btn btn--ghost btn--xs" onClick={() => archive(student)} type="button" aria-label="بایگانی">
            <Trash2 size={13} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="مدیریت دانش‌آموزان"
        subtitle="ثبت‌نام، پرونده تحصیلی و مشخصات اولیا"
        badge={`${faNumber(rows.length)} نفر`}
        actions={
          <button className="btn btn--primary" onClick={openCreate} type="button">
            <Plus size={16} />
            دانش‌آموز جدید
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
              placeholder="جست‌وجوی نام، کد یا شماره تماس…"
              aria-label="جست‌وجوی دانش‌آموز"
            />
          </div>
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
          rows={rows}
          rowKey={(student) => student.id}
          loading={list.loading}
          emptyTitle="دانش‌آموزی یافت نشد"
          emptyText="فیلترها را تغییر دهید یا دانش‌آموز جدید ثبت کنید."
        />
      </Card>

      <Modal
        open={formOpen}
        title={editing ? "ویرایش پرونده دانش‌آموز" : "ثبت‌نام دانش‌آموز جدید"}
        subtitle="اطلاعات هویتی و تماس اولیا"
        onClose={() => setFormOpen(false)}
        size="lg"
        footer={
          <>
            <button className="btn btn--ghost" onClick={() => setFormOpen(false)} type="button">
              انصراف
            </button>
            <button className="btn btn--primary" onClick={submit} disabled={saving} type="button">
              {saving ? "در حال ذخیره…" : "ذخیره پرونده"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="نام">
            <TextInput value={form.first_name} onChange={(event) => setForm({ ...form, first_name: event.target.value })} />
          </Field>
          <Field label="نام خانوادگی">
            <TextInput value={form.last_name} onChange={(event) => setForm({ ...form, last_name: event.target.value })} />
          </Field>
          <Field label="کد دانش‌آموزی" hint="در صورت خالی بودن، خودکار صادر می‌شود">
            <TextInput
              value={form.student_code ?? ""}
              onChange={(event) => setForm({ ...form, student_code: event.target.value })}
              className="ltr"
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
              <option value="">بدون کلاس</option>
              {classOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="نام پدر">
            <TextInput value={form.father_name} onChange={(event) => setForm({ ...form, father_name: event.target.value })} />
          </Field>
          <Field label="شماره تماس پدر">
            <TextInput
              value={form.father_phone}
              onChange={(event) => setForm({ ...form, father_phone: event.target.value })}
              className="ltr"
              inputMode="tel"
              placeholder="09xxxxxxxxx"
            />
          </Field>
          <Field label="نام مادر">
            <TextInput value={form.mother_name} onChange={(event) => setForm({ ...form, mother_name: event.target.value })} />
          </Field>
          <Field label="شماره تماس مادر">
            <TextInput
              value={form.mother_phone}
              onChange={(event) => setForm({ ...form, mother_phone: event.target.value })}
              className="ltr"
              inputMode="tel"
              placeholder="09xxxxxxxxx"
            />
          </Field>
        </div>
      </Modal>

      <Modal
        open={report !== null}
        title="کارنامه دانش‌آموز"
        onClose={() => setReport(null)}
        size="lg"
        footer={
          <button className="btn btn--primary" onClick={() => setReport(null)} type="button">
            بستن
          </button>
        }
      >
        {report && <ReportCardView report={report} />}
      </Modal>
    </div>
  );
}
