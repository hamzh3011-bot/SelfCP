import { BrandMark } from "./BrandMark";

export function Splash({ message = "در حال آماده‌سازی سامانه…" }: { message?: string }) {
  return (
    <div className="splash">
      <div className="splash__brand">
        <BrandMark size="lg" />
        <span>{message}</span>
      </div>
      <div className="splash__bar">
        <span />
      </div>
    </div>
  );
}
