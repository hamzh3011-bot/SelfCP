import type { Activity } from "../../types";
import { faRelative, initials } from "../../lib/format";

export function ActivityFeed({ activities }: { activities: Activity[] }) {
  if (activities.length === 0) {
    return (
      <div className="state">
        <p className="state__title">فعالیتی ثبت نشده است</p>
        <p className="state__text">رویدادهای سامانه پس از انجام عملیات کاربران در این بخش نمایش داده می‌شود.</p>
      </div>
    );
  }

  return (
    <div className="timeline">
      {activities.map((activity) => (
        <div className="timeline__item" key={activity.id}>
          <span className="avatar avatar--sm">{initials(activity.actor_name)}</span>
          <div className="timeline__body">
            <p className="timeline__text">
              <strong>{activity.actor_name}</strong> {activity.action}
            </p>
            <div className="timeline__meta">
              <span className="badge">{activity.actor_role}</span>
              <span className="timeline__dot" />
              <span>{faRelative(activity.created_at)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
