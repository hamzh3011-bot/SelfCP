import { useEffect, useState } from "react";
import { Save, Settings2 } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Field, TextInput, Textarea } from "../../components/ui/Field";
import { PageHeader } from "../../components/ui/PageHeader";
import { useToast } from "../../components/ui/Toast";
import { api } from "../../lib/api";
import { errorMessage, useApi } from "../../lib/useApi";

const FIELDS: { key: string; label: string; hint?: string; wide?: boolean; multiline?: boolean }[] = [
  { key: "school_name", label: "نام مدرسه" },
  { key: "school_level", label: "مقطع تحصیلی" },
  { key: "academic_year", label: "سال تحصیلی" },
  { key: "principal_name", label: "نام مدیر" },
  { key: "phone", label: "تلفن مدرسه" },
  { key: "attendance_threshold", label: "حد هشدار حضور", hint: "درصد حضور برای ارسال هشدار به اولیا" },
  { key: "sms_signature", label: "امضای پیامک", wide: true },
  { key: "address", label: "نشانی مدرسه", wide: true, multiline: true },
];

export function AdminSettingsPage() {
  const toast = useToast();
  const settings = useApi(() => api.settings.get(), []);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings.data) setValues(settings.data);
  }, [settings.data]);

  const save = async () => {
    setSaving(true);
    try {
      const result = await api.settings.save(values);
      setValues(result);
      toast("تنظیمات سامانه ذخیره شد.");
    } catch (error) {
      toast(errorMessage(error, "ذخیره تنظیمات انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title="تنظیمات سامانه"
        subtitle="اطلاعات مدرسه، سال تحصیلی و پیکربندی پیامک"
        actions={
          <button className="btn btn--primary" onClick={save} disabled={saving || settings.loading} type="button">
            <Save size={16} />
            {saving ? "در حال ذخیره…" : "ذخیره تنظیمات"}
          </button>
        }
      />

      <Card
        title="اطلاعات پایه"
        subtitle="این مقادیر در سربرگ‌ها و پیامک‌های سامانه استفاده می‌شود"
        action={
          <span className="badge badge--primary">
            <Settings2 size={12} />
            مدیر مدرسه
          </span>
        }
      >
        <div className="form-grid">
          {FIELDS.map((field) => (
            <Field key={field.key} label={field.label} hint={field.hint} className={field.wide ? "span-full" : ""}>
              {field.multiline ? (
                <Textarea
                  rows={3}
                  value={values[field.key] ?? ""}
                  onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
                />
              ) : (
                <TextInput
                  value={values[field.key] ?? ""}
                  onChange={(event) => setValues({ ...values, [field.key]: event.target.value })}
                />
              )}
            </Field>
          ))}
        </div>
      </Card>
    </div>
  );
}
