import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BookOpenCheck,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { BrandMark } from "../components/BrandMark";
import { Splash } from "../components/Splash";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../lib/api";
import { toLatinDigits } from "../lib/format";
import { roleHome } from "../lib/nav";

const DEMO_ACCOUNTS = [
  { role: "مدیر مدرسه", username: "admin", password: "admin1234" },
  { role: "معلم", username: "teacher", password: "teacher1234" },
  { role: "دانش‌آموز", username: "student", password: "student1234" },
  { role: "والدین", username: "parent", password: "parent1234" },
];

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "مدیریت یکپارچه مدرسه",
    text: "دانش‌آموزان، معلمان، کلاس‌ها و نمرات در یک سامانه",
  },
  {
    icon: UserRound,
    title: "پنل اختصاصی هر نقش",
    text: "دسترسی مستقل مدیر، معلم، دانش‌آموز و والدین",
  },
  {
    icon: Sparkles,
    title: "یادگیری هوشمند",
    text: "دستیار آموزشی، کلاس آنلاین و گزارش‌های دقیق",
  },
];

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recoveryHint, setRecoveryHint] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <Splash />;
  if (user) return <Navigate to={roleHome[user.role]} replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setRecoveryHint(false);

    const cleanUsername = toLatinDigits(username.trim());
    const cleanPassword = toLatinDigits(password);

    if (!cleanUsername || !cleanPassword) {
      setError("نام کاربری و رمز عبور را وارد کنید.");
      return;
    }

    setSubmitting(true);
    try {
      const account = await login(cleanUsername, cleanPassword);
      navigate(roleHome[account.role], { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "ورود ناموفق بود. دوباره تلاش کنید.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login">
      <div className="login__panel">
        <div className="login__inner">
          <div className="login__brand">
            <BrandMark size="sm" />
            <div>
              <strong>مدرسه حاجیه فاطمه شیرغلامی</strong>
              <small>سامانه آموزشی هوشمند • متوسطه اول</small>
            </div>
          </div>

          <h2>ورود به سامانه</h2>
          <p className="login__lead">
            برای ورود به پنل اختصاصی خود، نام کاربری و رمز عبور را وارد کنید.
          </p>

          <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label className="field__label" htmlFor="username">
                نام کاربری یا شماره موبایل
              </label>
              <div className="field__control">
                <UserRound className="field__icon" />
                <input
                  id="username"
                  className="input"
                  type="text"
                  autoComplete="username"
                  placeholder="مثلاً admin یا ۰۹۱۲۱۲۳۴۵۶۷"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="field">
              <label className="field__label" htmlFor="password">
                رمز عبور
              </label>
              <div className="field__control">
                <LockKeyhole className="field__icon" />
                <input
                  id="password"
                  className="input input--with-toggle"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="رمز عبور خود را وارد کنید"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={submitting}
                />
                <button
                  type="button"
                  className="field__toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div className="form__row">
              <span className="muted" style={{ fontSize: 11.5 }}>
                ورود شما به معنای پذیرش قوانین مدرسه است.
              </span>
              <button
                type="button"
                className="link"
                onClick={() => setRecoveryHint((prev) => !prev)}
              >
                رمز عبور را فراموش کرده‌اید؟
              </button>
            </div>

            {recoveryHint && (
              <p className="muted" style={{ fontSize: 11.5, marginTop: -6 }}>
                برای بازیابی رمز عبور، با دفتر مدرسه تماس بگیرید تا رمز جدید برای شما تعیین شود.
              </p>
            )}

            {error && (
              <div className="alert" role="alert">
                <AlertCircle size={15} />
                <span>{error}</span>
              </div>
            )}

            <button
              className="btn btn--primary btn--block login__submit"
              type="submit"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <span className="spinner" />
                  در حال ورود…
                </>
              ) : (
                <>
                  ورود به سامانه
                  <ArrowLeft size={17} />
                </>
              )}
            </button>
          </form>

          <div className="demo-box">
            <div className="demo-box__title">
              <BookOpenCheck size={13} />
              حساب‌های نمایشی برای بازبینی سامانه
            </div>
            <div className="demo-grid">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.username}
                  type="button"
                  className="demo-chip"
                  onClick={() => {
                    setUsername(account.username);
                    setPassword(account.password);
                    setError(null);
                  }}
                >
                  <strong>{account.role}</strong>
                  <span>
                    {account.username} / {account.password}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <p className="login__foot">
            این نسخه نمایشی برای بازبینی طراحی است؛ اطلاعات آن نمایشی بوده و به سامانه واقعی مدرسه
            متصل نیست.
          </p>
        </div>
      </div>

      <aside className="login__aside">
        <div className="login__aside-inner">
          <span className="login__aside-badge">
            <GraduationCap size={14} />
            سامانه اختصاصی مدرسه
          </span>
          <h1>
            سامانه آموزشی <em>هوشمند</em> مدرسه حاجیه فاطمه شیرغلامی
          </h1>
          <p className="login__aside-lead">
            مدیریت یکپارچه امور آموزشی، ارتباط مؤثر با والدین و یادگیری آنلاین؛ همه در یک محیط
            فارسی، ساده و حرفه‌ای.
          </p>

          <div className="feature-list">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div className="feature" key={feature.title}>
                  <span className="feature__icon">
                    <Icon size={17} strokeWidth={1.9} />
                  </span>
                  <div>
                    <strong>{feature.title}</strong>
                    <span>{feature.text}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="login__aside-foot">
          <strong>متوسطه اول</strong>
          <span>•</span>
          <span>پایه‌های هفتم، هشتم و نهم</span>
          <span>•</span>
          <span>سال تحصیلی ۱۴۰۵–۱۴۰۶</span>
        </div>
      </aside>
    </div>
  );
}
