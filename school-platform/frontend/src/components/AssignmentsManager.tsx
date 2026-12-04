import { useEffect, useMemo, useState } from "react";
import { ClipboardList, Pencil, Plus, Trash2, Users } from "lucide-react";
import { Card } from "./ui/Card";
import { DataTable, type Column } from "./ui/DataTable";
import { Field, Select, TextInput, Textarea } from "./ui/Field";
import { Modal } from "./ui/Modal";
import { StatusBadge } from "./ui/StatusBadge";
import { confirmDialog } from "./ui/Confirm";
import { useToast } from "./ui/Toast";
import { api } from "../lib/api";
import { errorMessage, useApi } from "../lib/useApi";
import { faNumber, faShortDate } from "../lib/format";
import type { AssignmentRow, ClassRow, SubmissionRow, SubjectRow } from "../types";

const KINDS = ["تکلیف", "آزمون", "پروژه"];

interface FormState {
  title: string;
  description: string;
  kind: string;
  class_id: number;
  subject_id: number;
  due_date: string;
  max_score: number;
}

function emptyForm(classes: ClassRow[], subjects: SubjectRow[]): FormState {
  const classId = classes[0]?.id ?? 0;
  const subject = subjects.find((item) => item.class_id === classId);
  return {
    title: "",
    description: "",
    kind: "تکلیف",
    class_id: classId,
    subject_id: subject?.id ?? 0,
    due_date: new Date().toISOString().slice(0, 10),
    max_score: 20,
  };
}

export function AssignmentsManager({ classes, subjects }: { classes: ClassRow[]; subjects: SubjectRow[] }) {
  const toast = useToast();
  const [classFilter, setClassFilter] = useState(0);
  const [kindFilter, setKindFilter] = useState("");
  const [editing, setEditing] = useState<AssignmentRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>(() => emptyForm(classes, subjects));
  const [saving, setSaving] = useState(false);
  const [grading, setGrading] = useState<AssignmentRow | null>(null);

  const list = useApi(
    () => api.assignments.list({ class_id: classFilter || null, kind: kindFilter || undefined }),
    [classFilter, kindFilter]
  );

  const formSubjects = useMemo(
    () => subjects.filter((item) => item.class_id === form.class_id),
    [subjects, form.class_id]
  );

  useEffect(() => {
    if (!formSubjects.some((item) => item.id === form.subject_id)) {
      setForm((current) => ({ ...current, subject_id: formSubjects[0]?.id ?? 0 }));
    }
  }, [formSubjects, form.subject_id]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm(classes, subjects));
    setFormOpen(true);
  };

  const openEdit = (row: AssignmentRow) => {
    setEditing(row);
    setForm({
      title: row.title,
      description: row.description,
      kind: row.kind,
      class_id: row.class_id,
      subject_id: row.subject_id,
      due_date: row.due_date,
      max_score: row.max_score,
    });
    setFormOpen(true);
  };

  const submit = async () => {
    if (!form.title.trim() || !form.subject_id) {
      toast("عنوان و درس را انتخاب کنید.", "error");
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.assignments.update(editing.id, {
          title: form.title,
          description: form.description,
          kind: form.kind,
          due_date: form.due_date,
          max_score: form.max_score,
        });
        toast("تکلیف ویرایش شد.");
      } else {
        await api.assignments.create(form);
        toast("تکلیف جدید ثبت شد.");
      }
      setFormOpen(false);
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "ثبت تکلیف انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: AssignmentRow) => {
    const ok = await confirmDialog(`«${row.title}» حذف شود؟ پاسخ‌های ثبت‌شده نیز حذف می‌شوند.`);
    if (!ok) return;
    try {
      await api.assignments.remove(row.id);
      toast("تکلیف حذف شد.");
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "حذف انجام نشد."), "error");
    }
  };

  const columns: Column<AssignmentRow>[] = [
    {
      key: "title",
      header: "عنوان",
      render: (row) => (
        <div>
          <strong>{row.title}</strong>
          <div className="muted small">{row.subject_name} • {row.class_name}</div>
        </div>
      ),
    },
    { key: "kind", header: "نوع", width: "100px", render: (row) => <StatusBadge status={row.kind} /> },
    { key: "due", header: "مهلت", width: "140px", render: (row) => faShortDate(row.due_date) },
    {
      key: "progress",
      header: "تحویل",
      width: "170px",
      render: (row) => {
        const percent = row.total_students ? (row.submitted_count / row.total_students) * 100 : 0;
        return (
          <div className="rate-cell">
            <div className="track">
              <div className="track__fill track__fill--accent" style={{ width: `${percent}%` }} />
            </div>
            <span>
              {faNumber(row.submitted_count)}/{faNumber(row.total_students)}
            </span>
          </div>
        );
      },
    },
    {
      key: "actions",
      header: "عملیات",
      align: "end",
      width: "210px",
      render: (row) => (
        <div className="table__actions">
          <button className="btn btn--soft btn--xs" onClick={() => setGrading(row)} type="button">
            <Users size={13} />
            پاسخ‌ها
          </button>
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
    <>
      <Card
        title="تکالیف و آزمون‌ها"
        subtitle="ثبت تکلیف، آزمون و پروژه و پیگیری تحویل دانش‌آموزان"
        action={
          <button className="btn btn--primary btn--sm" onClick={openCreate} type="button">
            <Plus size={15} />
            تکلیف جدید
          </button>
        }
      >
        <div className="toolbar">
          <Field label="کلاس">
            <Select value={classFilter} onChange={(event) => setClassFilter(Number(event.target.value))}>
              <option value={0}>همه کلاس‌ها</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="نوع">
            <Select value={kindFilter} onChange={(event) => setKindFilter(event.target.value)}>
              <option value="">همه انواع</option>
              {KINDS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
          <div className="toolbar__stat">
            <ClipboardList size={15} />
            <span>
              <b>{faNumber(list.data?.length ?? 0)}</b> مورد ثبت شده
            </span>
          </div>
        </div>

        <DataTable
          columns={columns}
          rows={list.data ?? []}
          rowKey={(row) => row.id}
          loading={list.loading}
          emptyTitle="تکلیفی ثبت نشده"
          emptyText="با دکمه «تکلیف جدید» اولین تکلیف را بسازید."
        />
      </Card>

      <Modal
        open={formOpen}
        title={editing ? "ویرایش تکلیف" : "تکلیف یا آزمون جدید"}
        subtitle="اطلاعات برای دانش‌آموزان کلاس نمایش داده می‌شود"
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
          <Field label="عنوان" className="span-full">
            <TextInput
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="مثال: حل تمرین‌های فصل سوم"
            />
          </Field>
          <Field label="نوع">
            <Select value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value })}>
              {KINDS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="کلاس">
            <Select
              value={form.class_id}
              onChange={(event) => setForm({ ...form, class_id: Number(event.target.value) })}
              disabled={Boolean(editing)}
            >
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="درس">
            <Select
              value={form.subject_id}
              onChange={(event) => setForm({ ...form, subject_id: Number(event.target.value) })}
              disabled={Boolean(editing)}
            >
              {formSubjects.length === 0 && <option value={0}>درسی برای این کلاس نیست</option>}
              {formSubjects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="مهلت تحویل">
            <TextInput
              type="date"
              value={form.due_date}
              onChange={(event) => setForm({ ...form, due_date: event.target.value })}
            />
          </Field>
          <Field label="نمره کل">
            <TextInput
              type="number"
              min={1}
              max={100}
              value={form.max_score}
              onChange={(event) => setForm({ ...form, max_score: Number(event.target.value) })}
            />
          </Field>
          <Field label="توضیحات" className="span-full">
            <Textarea
              rows={4}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="شرح تکلیف، منابع و نکات مهم…"
            />
          </Field>
        </div>
      </Modal>

      {grading && (
        <SubmissionsModal
          assignment={grading}
          onClose={() => {
            setGrading(null);
            list.reload();
          }}
        />
      )}
    </>
  );
}

function SubmissionsModal({ assignment, onClose }: { assignment: AssignmentRow; onClose: () => void }) {
  const toast = useToast();
  const submissions = useApi(() => api.assignments.submissions(assignment.id), [assignment.id]);
  const [draft, setDraft] = useState<Record<number, { status: string; score: string }>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  useEffect(() => {
    const map: Record<number, { status: string; score: string }> = {};
    (submissions.data ?? []).forEach((row) => {
      map[row.student_id] = { status: row.status, score: row.score === null ? "" : String(row.score) };
    });
    setDraft(map);
  }, [submissions.data]);

  const saveRow = async (row: SubmissionRow) => {
    const values = draft[row.student_id];
    if (!values) return;
    setSavingId(row.student_id);
    try {
      await api.assignments.gradeSubmission(row.id, {
        status: values.status,
        score: values.score === "" ? null : Number(values.score),
      });
      toast("نمره تکلیف ثبت شد.");
      submissions.reload();
    } catch (error) {
      toast(errorMessage(error, "ثبت نمره انجام نشد."), "error");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Modal
      open
      title={assignment.title}
      subtitle={`${assignment.subject_name} • ${assignment.class_name} • مهلت ${faShortDate(assignment.due_date)}`}
      onClose={onClose}
      size="lg"
      footer={
        <button className="btn btn--primary" onClick={onClose} type="button">
          بستن
        </button>
      }
    >
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>دانش‌آموز</th>
              <th style={{ width: 160 }}>وضعیت</th>
              <th style={{ width: 120 }}>نمره</th>
              <th style={{ width: 90 }} />
            </tr>
          </thead>
          <tbody>
            {(submissions.data ?? []).map((row) => {
              const values = draft[row.student_id] ?? { status: row.status, score: "" };
              return (
                <tr key={row.student_id}>
                  <td className="strong">{row.student_name}</td>
                  <td>
                    <Select
                      className="input--sm"
                      value={values.status}
                      disabled={row.id === 0}
                      onChange={(event) =>
                        setDraft({ ...draft, [row.student_id]: { ...values, status: event.target.value } })
                      }
                    >
                      {["در انتظار", "انجام شد", "تأخیر"].map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td>
                    <TextInput
                      className="input--sm"
                      type="number"
                      min={0}
                      max={assignment.max_score}
                      step={0.25}
                      placeholder="—"
                      disabled={row.id === 0}
                      value={values.score}
                      onChange={(event) =>
                        setDraft({ ...draft, [row.student_id]: { ...values, score: event.target.value } })
                      }
                    />
                  </td>
                  <td>
                    {row.id === 0 ? (
                      <span className="muted small">تحویل نشده</span>
                    ) : (
                      <button
                        className="btn btn--soft btn--xs"
                        type="button"
                        onClick={() => saveRow(row)}
                        disabled={savingId === row.student_id}
                      >
                        ثبت
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {submissions.loading && (
        <div className="table__state">
          <span className="spinner" />
          در حال دریافت پاسخ‌ها…
        </div>
      )}
    </Modal>
  );
}
