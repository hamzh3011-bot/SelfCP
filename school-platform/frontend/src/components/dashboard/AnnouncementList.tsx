import { Megaphone, Pin } from "lucide-react";
import type { Announcement } from "../../types";
import { faRelative } from "../../lib/format";

function audienceClass(audience: string): string {
  if (audience === "والدین") return "badge badge--primary";
  if (audience === "دانش‌آموزان") return "badge badge--accent";
  return "badge";
}

export function AnnouncementList({ announcements }: { announcements: Announcement[] }) {
  if (announcements.length === 0) {
    return (
      <div className="state">
        <p className="state__title">اطلاعیه‌ای منتشر نشده است</p>
        <p className="state__text">اطلاعیه‌های جدید مدرسه در این بخش به نمایش درمی‌آید.</p>
      </div>
    );
  }

  return (
    <div className="notice-list">
      {announcements.map((announcement) => (
        <article className="notice" key={announcement.id}>
          <span className="notice__icon">
            {announcement.pinned ? <Pin size={16} /> : <Megaphone size={16} />}
          </span>
          <div className="notice__body">
            <h3 className="notice__title">
              {announcement.title}
              {announcement.pinned && <span className="badge badge--warning">سنجاق‌شده</span>}
            </h3>
            <p className="notice__text">{announcement.body}</p>
            <div className="notice__meta">
              <span className={audienceClass(announcement.audience)}>{announcement.audience}</span>
              <span>{announcement.author}</span>
              <span className="timeline__dot" />
              <span>{faRelative(announcement.created_at)}</span>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
