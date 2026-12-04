import { useEffect, useMemo, useState } from "react";
import { Check, Clock3, Save, UserX } from "lucide-react";
import { Card } from "./ui/Card";
import { DataTable, type Column } from "./ui/DataTable";
import { Field, Select, TextInput } from "./ui/Field";
import { Tabs } from "./ui/Tabs";
import { useToast } from "./ui/Toast";
import { api } from "../lib/api";
import { errorMessage, useApi } from "../lib/useApi";
import { faDate, faNumber, faPercent } from "../lib/format";
import type { AttendanceSummaryRow, ClassRow } from "../types";

const STATUS_OPTIONS = [
  { key: "present", label: "حاضر", icon: Check },
  { key: "absent", label: "غایب", icon: UserX },
  { key: "late", label: "تأخیر", icon: Clock3 },
];

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function AttendanceManager({ classes }: { classes: ClassRow[] }) {
  const toast = useToast();
  const [tab, setTab] = useState("daily");
  const [classId, setClassId] = useState<number>(classes[0]?.id ?? 0);
  const [day, setDay] = useState(todayIso());
  const [statuses, setStatuses] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);

  const daily = useApi(
    () => (classId ? api.attendance.day(classId, day) : Promise.resolve(null)),
    [classId, day]
  );
  const summary = useApi(
    () => (classId && tab === "summary" ? api.attendance.summary(classId) : Promise.resolve([])),
    [classId, tab]
  );

  useEffect(() => {
    if (!daily.data) return;
    const map: Record<number, string> = {};
    daily.data.rows.forEach((row) => {
      map[row.student_id] = row.status ?? "present";
    });
    setStatuses(map);
  }, [daily.data]);

  const counts = useMemo(() => {
    const result = { present: 0, absent: 0, late: 0 };
    Object.values(statuses).forEach((status) => {
      if (status in result) result[status as keyof typeof result] += 1;
    });
    return result;
  }, [statuses]);

  const save = async () => {
    if (!classId || !daily.data) return;
    setSaving(true);
    try {
      await api.attendance.save(
        classId,
        day,
        daily.data.rows.map((row) => ({ student_id: row.student_id, status: statuses[row.student_id] ?? "present" }))
      );
      toast("حضور و غیاب این روز ذخیره شد.");
      daily.reload();
    } catch (error) {
      toast(errorMessage(error, "ذخیره حضور و غیاب انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  const summaryColumns: Column<AttendanceSummaryRow>[] = [
    { key: "name", header: "دانش‌آموز", render: (row) => <span className="strong">{row.full_name}</span> },
    { key: "present", header: "حاضر", align: "center", render: (row) => faNumber(row.present) },
    { key: "absent", header: "غایب", align: "center", render: (row) => faNumber(row.absent) },
    { key: "late", header: "تأخیر", align: "center", render: (row) => faNumber(row.late) },
    {
      key: "rate",
      header: "نرخ حضور",
      align: "end",
      width: "190px",
      render: (row) => (
        <div className="rate-cell">
          <div className="track">
            <div
              className={`track__fill ${row.rate >= 90 ? "track__fill--accent" : ""}`}
              style={{ width: `${Math.min(100, row.rate)}%` }}
            />
          </div>
          <span>{faPercent(row.rate)}</span>
        </div>
      ),
    },
  ];

  return (
    <Card
      title="حضور و غیاب"
      subtitle="ثبت روزانه و گزارش حضور دانش‌آموزان"
      action={
        tab === "daily" ? (
          <button className="btn btn--primary btn--sm" onClick={save} disabled={saving || !daily.data} type="button">
            <Save size={15} />
            {saving ? "در حال ذخیره…" : "ذخیره حضور"}
          </button>
        ) : undefined
      }
    >
      <Tabs
        tabs={[
          { key: "daily", label: "ثبت روزانه" },
          { key: "summary", label: "گزارش ۳۰ روز" },
        ]}
        value={tab}
        onChange={setTab}
      />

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
        {tab === "daily" && (
          <Field label="تاریخ">
            <TextInput type="date" value={day} onChange={(event) => setDay(event.target.value)} />
          </Field>
        )}
        {tab === "daily" && (
          <div className="toolbar__stat">
            <span>حاضر: <b>{faNumber(counts.present)}</b></span>
            <span>غایب: <b>{faNumber(counts.absent)}</b></span>
            <span>تأخیر: <b>{faNumber(counts.late)}</b></span>
          </div>
        )}
      </div>

      {tab === "daily" && daily.data && (
        <>
          <p className="toolbar__hint">{faDate(daily.data.day)}</p>
          <div className="roster">
            {daily.data.rows.map((row) => (
              <div className="roster__row" key={row.student_id}>
                <div className="roster__name">
                  <span className="avatar avatar--sm">{row.full_name.slice(0, 1)}</span>
                  <span>{row.full_name}</span>
                </div>
                <div className="segmented" role="group" aria-label={`وضعیت ${row.full_name}`}>
                  {STATUS_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    const active = (statuses[row.student_id] ?? "present") === option.key;
                    return (
                      <button
                        key={option.key}
                        type="button"
                        className={`segmented__item segmented__item--${option.key} ${active ? "is-active" : ""}`}
                        onClick={() =>
                          setStatuses((current) => ({ ...current, [row.student_id]: option.key }))
                        }
                      >
                        <Icon size={14} />
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {daily.data.rows.length === 0 && (
              <div className="table__state">دانش‌آموزی در این کلاس ثبت نشده است.</div>
            )}
          </div>
        </>
      )}

      {tab === "daily" && daily.loading && (
        <div className="table__state">
          <span className="spinner" />
          در حال دریافت فهرست کلاس…
        </div>
      )}

      {tab === "summary" && (
        <DataTable
          columns={summaryColumns}
          rows={summary.data ?? []}
          rowKey={(row) => row.student_id}
          loading={summary.loading}
          emptyTitle="گزارشی موجود نیست"
        />
      )}
    </Card>
  );
}
