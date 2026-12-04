import { useState } from "react";
import { FileText, Link2, PlayCircle, Plus, ScrollText } from "lucide-react";
import { Card } from "./ui/Card";
import { Field, Select, TextInput } from "./ui/Field";
import { Modal } from "./ui/Modal";
import { useToast } from "./ui/Toast";
import { api } from "../lib/api";
import { errorMessage, useApi } from "../lib/useApi";
import { faNumber, faRelative } from "../lib/format";
import type { SubjectRow } from "../types";

const KINDS = ["جزوه", "ویدیو", "لینک", "آزمون"];
const ICONS: Record<string, typeof FileText> = {
  جزوه: FileText,
  ویدیو: PlayCircle,
  لینک: Link2,
  آزمون: ScrollText,
};

export function ResourcesManager({ subjects }: { subjects: SubjectRow[] }) {
  const toast = useToast();
  const list = useApi(() => api.resources.list(), []);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    kind: "جزوه",
    subject_id: subjects[0]?.id ?? 0,
    url: "",
  });

  const openCreate = () => {
    setForm({ title: "", kind: "جزوه", subject_id: subjects[0]?.id ?? 0, url: "" });
    setOpen(true);
  };

  const submit = async () => {
    if (!form.title.trim() || !form.subject_id) {
      toast("عنوان و درس را انتخاب کنید.", "error");
      return;
    }
    setSaving(true);
    try {
      await api.resources.create({
        title: form.title,
        kind: form.kind,
        subject_id: form.subject_id,
        url: form.url,
      });
      toast("منبع آموزشی برای دانش‌آموزان منتشر شد.");
      setOpen(false);
      list.reload();
    } catch (error) {
      toast(errorMessage(error, "انتشار منبع انجام نشد."), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Card
        title="منابع آموزشی من"
        subtitle="جزوه‌ها و لینک‌هایی که دانش‌آموزان کلاس می‌بینند"
        action={
          <button className="btn btn--soft btn--sm" onClick={openCreate} type="button">
            <Plus size={14} />
            منبع جدید
          </button>
        }
      >
        {(list.data ?? []).length === 0 ? (
          <div className="state">
            <p className="state__title">منبعی منتشر نشده است</p>
            <p className="state__text">با دکمه «منبع جدید» جزوه یا ویدیوی آموزشی اضافه کنید.</p>
          </div>
        ) : (
          <div className="resource-grid">
            {(list.data ?? []).map((item) => {
              const Icon = ICONS[item.kind] ?? FileText;
              return (
                <article className="resource" key={item.id}>
                  <span className="resource__icon">
                    <Icon size={18} />
                  </span>
                  <div className="resource__body">
                    <strong>{item.title}</strong>
                    <span>
                      {item.subject_name} • {item.class_name}
                    </span>
                    <small>{faRelative(item.created_at)}</small>
                  </div>
                  {item.url && (
                    <a className="btn btn--ghost btn--xs" href={item.url} target="_blank" rel="noreferrer">
                      <Link2 size={12} />
                    </a>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        open={open}
        title="انتشار منبع آموزشی"
        subtitle="منبع برای دانش‌آموزان کلاس درس انتخاب‌شده نمایش داده می‌شود"
        onClose={() => setOpen(false)}
        footer={
          <>
            <button className="btn btn--ghost" onClick={() => setOpen(false)} type="button">
              انصراف
            </button>
            <button className="btn btn--primary" onClick={submit} disabled={saving} type="button">
              {saving ? "در حال انتشار…" : "انتشار منبع"}
            </button>
          </>
        }
      >
        <div className="form-grid">
          <Field label="عنوان" className="span-full">
            <TextInput value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} />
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
          <Field label="درس">
            <Select
              value={form.subject_id}
              onChange={(event) => setForm({ ...form, subject_id: Number(event.target.value) })}
            >
              {subjects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} • {item.class_name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="نشانی فایل یا لینک" className="span-full" hint="اختیاری — می‌توانید لینک جزوه یا ویدیو را وارد کنید">
            <TextInput
              value={form.url}
              onChange={(event) => setForm({ ...form, url: event.target.value })}
              className="ltr"
              placeholder="https://…"
            />
          </Field>
        </div>
        <p className="muted small" style={{ marginTop: 10 }}>
          {faNumber((list.data ?? []).length)} منبع تاکنون منتشر کرده‌اید.
        </p>
      </Modal>
    </>
  );
}
