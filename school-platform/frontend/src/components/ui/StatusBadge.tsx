const TONES: { keywords: string[]; tone: string }[] = [
  { keywords: ["انجام شد", "پرداخت شده", "ارسال شد", "در حال برگزاری", "حاضر", "فعال"], tone: "success" },
  { keywords: ["در انتظار", "برنامه‌ریزی‌شده", "پرداخت جزئی", "تأخیر", "در دست بررسی"], tone: "warning" },
  { keywords: ["معوق", "غایب", "پایان‌یافته", "بایگانی", "لغو"], tone: "danger" },
  { keywords: ["آزمون", "پروژه", "تکلیف"], tone: "primary" },
];

export function StatusBadge({ status }: { status: string }) {
  const match = TONES.find((entry) => entry.keywords.includes(status));
  const tone = match?.tone ?? "accent";
  return <span className={`badge badge--${tone}`}>{status}</span>;
}
