import { ExternalLink, FileText, Link2, PlayCircle, ScrollText } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { PageHeader } from "../../components/ui/PageHeader";
import { api } from "../../lib/api";
import { useApi } from "../../lib/useApi";
import { faNumber, faRelative } from "../../lib/format";
import type { ResourceRow } from "../../types";

const ICONS: Record<string, typeof FileText> = {
  جزوه: FileText,
  ویدیو: PlayCircle,
  لینک: Link2,
  آزمون: ScrollText,
};

export function StudentResourcesPage() {
  const { data, loading } = useApi(() => api.resources.list(), []);
  const groups = (data ?? []).reduce<Record<string, ResourceRow[]>>((acc, item) => {
    acc[item.kind] = acc[item.kind] ?? [];
    acc[item.kind].push(item);
    return acc;
  }, {});

  return (
    <div className="page">
      <PageHeader
        title="منابع آموزشی"
        subtitle="جزوه‌ها، ویدیوها و منابع منتشرشده معلمان"
        badge={`${faNumber(data?.length ?? 0)} منبع`}
      />

      {loading ? (
        <div className="skeleton" style={{ height: 320 }} />
      ) : (data ?? []).length === 0 ? (
        <Card>
          <div className="state">
            <p className="state__title">منبعی منتشر نشده است</p>
            <p className="state__text">معلمان می‌توانند از بخش تکالیف، منبع آموزشی اضافه کنند.</p>
          </div>
        </Card>
      ) : (
        Object.entries(groups).map(([kind, items]) => {
          const Icon = ICONS[kind] ?? FileText;
          return (
            <Card key={kind} title={kind} subtitle={`${faNumber(items.length)} مورد`}>
              <div className="resource-grid">
                {items.map((item) => (
                  <article className="resource" key={item.id}>
                    <span className="resource__icon">
                      <Icon size={19} />
                    </span>
                    <div className="resource__body">
                      <strong>{item.title}</strong>
                      <span>
                        {item.subject_name} • {item.teacher_name}
                      </span>
                      <small>{faRelative(item.created_at)}</small>
                    </div>
                    {item.url && (
                      <a className="btn btn--ghost btn--xs" href={item.url} target="_blank" rel="noreferrer">
                        <ExternalLink size={13} />
                        باز کردن
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}
