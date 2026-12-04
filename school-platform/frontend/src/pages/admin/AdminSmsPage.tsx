import { useState } from "react";
import { MessageSquareText, Send } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { DataTable, type Column } from "../../components/ui/DataTable";
import { Field, Select, Textarea } from "../../components/ui/Field";
import { PageHeader } from "../../components/ui/PageHeader";
import { StatusBadge } from "../../components/ui/StatusBadge";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../lib/api";
import { errorMessage, useApi } from "../../lib/useApi";
import { faNumber, faRelative, toPersianDigits } from "../../lib/format";
import type { SmsLogRow } from "../../types";

const TEMPLATES: Record<string, string> = {
  "غیبت": "اولیای گرامی {parent}، فرزند شما {name} از کلاس {class} امروز در مدرسه حاضر نبود. لطفاً پیگیری فرمایید.",
  "ثبت نمرات": "اولیای گرامی {parent}، نمرات {name} در سامانه آموزشی مدرسه ثبت شد. برای مشاهده به پنل والدین مراجعه کنید.",
  "شهریه": "اولیای گرامی {parent}، سررسید شهریه {name} نزدیک است. لطفاً از بخش وضعیت شهریه پیگیری کنید.",
  "جلسه اولیا": "اولیای گرامی {parent}، جلسه اولیا و مربیان روز پنجشنبه ساعت ۱۶ در سالن اجتماعات برگزار می‌شود.",
  "اطلاعیه": "اولیای گرامی {parent}، اطلاعیه جدید مدرسه در سامانه آموزشی منتشر شد.",
  "دستی": "",
};

const EVENTS = Object.keys(TEMPLATES);

export function AdminSmsPage() {
  const toast = useToast();
  const [event, setEvent] = useState(EVENTS[0]);
  const [classId, setClassId] = useState<number | null>(null);
  const [text, setText] = useState(TEMPLATES[EVENTS[0]]);
  const [sending, setSending] = useState(false);
  const classes = useApi(() => api.classes.list(), []);
  const logs = useApi(() => api.sms.logs(), []);

  const send = async () => {
    if (!text.trim()) {
      toast("متن پیامک را وارد کنید.", "error");
      return;
    }
    setSending(true);
    try {
      const result = await api.sms.send({ event, body: text, class_id: classId });
      toast(`${faNumber(result.sent)} پیامک ارسال شد${result.skipped ? ` • ${faNumber(result.skipped)} مورد بدون شماره` : ""}.`);
      logs.reload();
    } catch (error) {
      toast(errorMessage(error, "ارسال پیامک انجام نشد."), "error");
    } finally {
      setSending(false);
    }
  };

  const columns: Column<SmsLogRow>[] = [
    {
      key: "recipient",
      header: "گیرنده",
      render: (row) => (
        <div className="stacked">
          <strong>{row.recipient_name}</strong>
          <small className="ltr">{toPersianDigits(row.mobile)}</small>
        </div>
      ),
    },
    { key: "body", header: "متن", render: (row) => <span className="muted clamp">{row.body}</span> },
    { key: "event", header: "رویداد", width: "120px", render: (row) => <span className="badge">{row.event}</span> },
    { key: "status", header: "وضعیت", width: "110px", render: (row) => <StatusBadge status={row.status} /> },
    { key: "time", header: "زمان", width: "120px", render: (row) => faRelative(row.created_at) },
  ];

  return (
    <div className="page">
      <PageHeader title="سامانه پیامک" subtitle="ارسال پیامک به اولیای دانش‌آموزان و پیگیری گزارش ارسال" />

      <div className="split-grid">
        <Card
          title="ارسال پیامک گروهی"
          subtitle="متن برای پدر و مادر هر دانش‌آموز ارسال می‌شود"
          action={<span className="badge badge--accent">نسخه نمایشی</span>}
        >
          <div className="form-grid">
            <Field label="رویداد / قالب">
              <Select
                value={event}
                onChange={(value) => {
                  const next = value.target.value;
                  setEvent(next);
                  if (TEMPLATES[next]) setText(TEMPLATES[next]);
                }}
              >
                {EVENTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="مخاطبان">
              <Select value={classId ?? ""} onChange={(value) => setClassId(value.target.value ? Number(value.target.value) : null)}>
                <option value="">همه کلاس‌ها</option>
                {(classes.data ?? []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="متن پیامک"
              className="span-full"
              hint="متغیرهای {name}، {class} و {parent} با اطلاعات هر دانش‌آموز جایگزین می‌شوند."
            >
              <Textarea rows={6} value={text} onChange={(value) => setText(value.target.value)} />
            </Field>
          </div>
          <div className="form-foot">
            <span className="muted small">{faNumber(text.length)} نویسه</span>
            <button className="btn btn--primary" onClick={send} disabled={sending} type="button">
              <Send size={15} />
              {sending ? "در حال ارسال…" : "ارسال پیامک"}
            </button>
          </div>
        </Card>

        <Card title="گزارش ارسال" subtitle="آخرین پیامک‌های ارسال‌شده" action={<MessageSquareText size={16} />}>
          <DataTable
            columns={columns}
            rows={logs.data ?? []}
            rowKey={(row) => row.id}
            loading={logs.loading}
            emptyTitle="پیامکی ارسال نشده"
            emptyText="پس از ارسال، گزارش در این بخش نمایش داده می‌شود."
          />
        </Card>
      </div>
    </div>
  );
}
