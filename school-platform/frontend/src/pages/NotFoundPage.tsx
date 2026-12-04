import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { BrandMark } from "../components/BrandMark";
import { useAuth } from "../context/AuthContext";
import { roleHome } from "../lib/nav";

export function NotFoundPage() {
  const { user } = useAuth();
  const home = user ? roleHome[user.role] : "/login";

  return (
    <div className="splash">
      <div className="state" style={{ maxWidth: 420 }}>
        <BrandMark size="lg" />
        <span className="state__icon" style={{ background: "var(--primary-soft)", color: "var(--primary)" }}>
          <Compass size={22} />
        </span>
        <p className="state__title">این صفحه پیدا نشد</p>
        <p className="state__text">
          نشانی واردشده در سامانه وجود ندارد یا دسترسی به آن برای نقش شما مجاز نیست.
        </p>
        <Link className="btn btn--primary" to={home}>
          بازگشت به صفحه اصلی
        </Link>
      </div>
    </div>
  );
}
