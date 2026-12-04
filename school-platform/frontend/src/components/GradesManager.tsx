import { useEffect, useMemo, useState } from "react";
import { ClipboardList, FileBarChart, Save } from "lucide-react";
import { Card } from "./ui/Card";
import { DataTable, type Column } from "./ui/DataTable";
import { Field, Select } from "./ui/Field";
import { Modal } from "./ui/Modal";
import { useToast } from "./ui/Toast";
import { ReportCardView } from "./ReportCardView";
import { api } from "../lib/api";
import { errorMessage, useApi } from "../lib/useApi";
import { faNumber, faScore, toPersianDigits } from "../lib/format";
import type { ClassRow, ReportCard, Student, SubjectRow } from "../types";

const TERMS = ["نیمسال اول", "نیمسال دوم"];

export function GradesManager({ classes, subjects }: { classes: ClassRow[]; subjects: SubjectRow[] }) {
  const toast = useToast();
  const [classId, setClassId] = useState<number>(classes[0]?.id ?? 0);
  const [subjectId, setSubjectId] = useState<number>(0);
  const [term, setTerm] = useState(TERMS[0]);
  const [scores, setScores] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [report, setReport] = useState<ReportCard | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const classSubjects = useMemo(() => subjects.filter((s) => s.class_id === classId), [subjects, classId]);

  useEffect(() => {
    if (!classSubjects.some((s) => s.id === subjectId)) {
      setSubjectId(classSubjects[0]?.id ?? 0);
    }
  }, [classSubjects, subjectId]);

  const students = useApi(() => (classId ? api.classes.students(classId) : Promise.resolve([])), [classId]);
  const grades = useApi(
    () => (subjectId ? api.grades.list({ subject_id: subjectId, term }) : Promise.resolve([])),
    [subjectId, term]
  );

  useEffect(() => {
    const map: Record<number, string> = {};
    (grades.data ?? []).forEach((row) => {
      map[row.student_id] = String(row.score);
    });
    setScores(map);
  }, [grades.data]);

  const subject = subjects.find((s) => s.id === subjectId);
  const entered = Object.values(scores).filter((value) => value !== "").map(Number);
  const average = entered.length ? entered.reduce((sum, value) => sum + value, 0) / entered.length : 0;

  const save = async () => {
    if (!subjectId) return;
    setSaving(true);
    try {
      const entries = (students.data ?? []).map((student) => {
        const raw = scores[student.id];
        const value = raw === undefined || raw === "" ? null : Math.min(20, Math.max(0, Number(raw)));
        return { student_id: student.id, score: value };
      });
      const result = await api.grades.saveBulk(subjectId, term, entries);
      toast(`${faNumber(result.saved)} نمره ذخیره شد.`);
      grades.reload();
    } catch (error) {
      toast(errorMessage(error, "ذخیره نمرات انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  const openReport = async (student: Student) => {
    setReportLoading(true);
    try {
      setReport(await api.grades.report(student.id));
    } catch (error) {
      toast(errorMessage(error, "دریافت کارنامه انجام نشد."), "error");
    } finally {
      setReportLoading(false);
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
    {
      key: "score",
      header: "نمره (از ۲۰)",
      width: "160px",
      render: (student) => (
        <input
          className="input input--sm score-input"
          type="number"
          min={0}
          max={20}
          step={0.25}
          placeholder="—"
          value={scores[student.id] ?? ""}
          onChange={(event) => setScores((current) => ({ ...current, [student.id]: event.target.value }))}
          aria-label={`نمره ${student.full_name}`}
        />
      ),
    },
    {
      key: "status",
      header: "وضعیت",
      width: "120px",
      render: (student) => (
        <span className={`badge ${scores[student.id] ? "badge--success" : "badge--warning"}`}>
          {scores[student.id] ? "ثبت شده" : "ثبت نشده"}
        </span>
      ),
    },
    {
      key: "actions",
      header: "کارنامه",
      width: "110px",
      align: "end",
      render: (student) => (
        <button className="btn btn--soft btn--xs" onClick={() => openReport(student)} type="button">
          <FileBarChart size={14} />
          مشاهده
        </button>
      ),
    },
  ];

  return (
    <>
      <Card
        title="ثبت و ویرایش نمرات"
        subtitle="نمره‌ها به‌صورت خودکار در کارنامه دانش‌آموز اعمال می‌شوند"
        action={
          <button className="btn btn--primary btn--sm" onClick={save} disabled={saving || !subjectId} type="button">
            <Save size={15} />
            {saving ? "در حال ذخیره…" : "ذخیره نمرات"}
          </button>
        }
      >
        <div className="toolbar">
          <Field label="کلاس">
            <Select value={classId} onChange={(event) => setClassId(Number(event.target.value))}>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="درس">
            <Select value={subjectId} onChange={(event) => setSubjectId(Number(event.target.value))}>
              {classSubjects.length === 0 && <option value={0}>درسی ثبت نشده</option>}
              {classSubjects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="نیمسال">
            <Select value={term} onChange={(event) => setTerm(event.target.value)}>
              {TERMS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
          <div className="toolbar__stat">
            <ClipboardList size={15} />
            <span>
              میانگین واردشده: <b>{faScore(average)}</b>
            </span>
          </div>
        </div>

        {subject && (
          <p className="toolbar__hint">
            {subject.name} • {subject.teacher_name} • {faNumber(students.data?.length ?? 0)} دانش‌آموز
          </p>
        )}

        <DataTable
          columns={columns}
          rows={students.data ?? []}
          rowKey={(row) => row.id}
          loading={students.loading || grades.loading}
          emptyTitle="دانش‌آموزی در این کلاس نیست"
          emptyText="ابتدا از بخش دانش‌آموزان، دانش‌آموز را به کلاس اختصاص دهید."
        />
      </Card>

      <Modal
        open={report !== null || reportLoading}
        title="کارنامه دانش‌آموز"
        subtitle="نتیجه نیمسال‌های ثبت‌شده"
        onClose={() => setReport(null)}
        size="lg"
        footer={
          <button className="btn btn--primary" onClick={() => setReport(null)} type="button">
            بستن
          </button>
        }
      >
        {reportLoading || !report ? (
          <div className="table__state">
            <span className="spinner" />
            در حال دریافت کارنامه…
          </div>
        ) : (
          <ReportCardView report={report} />
        )}
      </Modal>
    </>
  );
}
