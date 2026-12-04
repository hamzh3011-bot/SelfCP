import { LockKeyhole, Sparkles } from "lucide-react";
import { Card } from "../components/ui/Card";
import { useAuth } from "../context/AuthContext";
import { navByRole, roleHome, roleLabels, stageLabels } from "../lib/nav";
import type { Role } from "../types";

export function RoleHome({ role }: { role: Role }) {
  const { user } = useAuth();
  if (!user) return null;

  const upcoming = navByRole[role].groups
    .flatMap((group) => group.items)
    .filter((item) => item.path !== roleHome[role])
    .slice(0, 3);

  return (
    <div className="welcome">
      <section className="welcome__card">
        <span className="hero__eyebrow">
          <Sparkles size={13} />
          پنل {roleLabels[role]}
        </span>
        <h2>سلام، {user.full_name}</h2>
        <p>
          شما با نقش «{roleLabels[role]}» وارد سامانه شده‌اید. ساختار منوها، مسیرها و سطح دسترسی
          این نقش آماده است و امکانات اختصاصی آن در مرحله چهارم توسعه فعال می‌شود.
        </p>
      </section>

      <div className="welcome__grid">
        {upcoming.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.path}>
              <span className="soon__icon" style={{ width: 48, height: 48, margin: "0 0 12px", borderRadius: 15 }}>
                <Icon size={21} strokeWidth={1.8} />
              </span>
              <h3 className="card__title">{item.label}</h3>
              <p className="card__sub" style={{ marginTop: 4, lineHeight: 1.95 }}>
                {item.description}
              </p>
              <span className="badge badge--accent" style={{ marginTop: 10 }}>
                {stageLabels[item.stage ?? 4]}
              </span>
            </Card>
          );
        })}
      </div>

      <Card title="دسترسی شما" subtitle="سطح دسترسی بر اساس نقش کاربری تعیین می‌شود">
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
          <span className="notice__icon">
            <LockKeyhole size={16} />
          </span>
          <p className="card__sub" style={{ lineHeight: 2 }}>
            در این نسخه تنها صفحه خوش‌آمدگویی نقش شما فعال است. دسترسی به نمرات، حضور و غیاب و
            اطلاعات تحصیلی فقط برای حساب‌های مجاز و مطابق با سیاست حریم خصوصی مدرسه فراهم می‌شود.
          </p>
        </div>
      </Card>
    </div>
  );
}
