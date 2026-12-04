import { Link } from "react-router-dom";
import { ArrowRight, Construction, Layers } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { roleHome, stageLabels } from "../lib/nav";

interface ComingSoonPageProps {
  title: string;
  stage: number;
  description?: string;
}

export function ComingSoonPage({ title, stage, description }: ComingSoonPageProps) {
  const { user } = useAuth();
  const home = user ? roleHome[user.role] : "/login";

  return (
    <div className="soon">
      <div className="soon__card">
        <span className="soon__icon">
          <Construction size={32} strokeWidth={1.6} />
        </span>
        <span className="badge badge--primary">در دست ساخت</span>
        <h2 style={{ marginTop: 10 }}>{title}</h2>
        <p className="soon__text">
          {description ??
            "این بخش مطابق نقشه راه سامانه در مرحله بعدی توسعه آماده می‌شود و پس از تأیید شما فعال خواهد شد."}
        </p>
        <span className="soon__stage">
          <Layers size={13} />
          این بخش در {stageLabels[stage] ?? "مرحله بعد"} توسعه فعال می‌شود
        </span>
        <div className="soon__actions">
          <Link to={home} className="btn btn--primary">
            بازگشت به داشبورد
            <ArrowRight size={16} />
          </Link>
        </div>
        <p className="soon__note">
          دسترسی این بخش بر اساس نقش کاربری و مجوزهای تعریف‌شده در سامانه تنظیم می‌شود.
        </p>
      </div>
    </div>
  );
}
