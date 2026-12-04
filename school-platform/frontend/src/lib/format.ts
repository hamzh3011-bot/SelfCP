const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

export function faNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat("fa-IR", options).format(value);
}

export function faPercent(value: number): string {
  return `${faNumber(Math.round(value))}٪`;
}

export function faScore(value: number): string {
  return faNumber(value, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function toPersianDigits(input: string): string {
  return input.replace(/\d/g, (digit) => FA_DIGITS[Number(digit)]);
}

export function toLatinDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const WEEKDAYS = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];

const jalaliFormatter = new Intl.DateTimeFormat("en-u-ca-persian", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

function jalaliParts(value: Date | string) {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = jalaliFormatter.formatToParts(date);
  const pick = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return { date, year: pick("year"), month: pick("month"), day: pick("day") };
}

export function faDate(value: Date | string): string {
  const { date, year, month, day } = jalaliParts(value);
  return `${WEEKDAYS[date.getDay()]} ${toPersianDigits(String(day))} ${JALALI_MONTHS[month - 1]} ${toPersianDigits(String(year))}`;
}

export function faShortDate(value: Date | string): string {
  const { year, month, day } = jalaliParts(value);
  return `${toPersianDigits(String(day))} ${JALALI_MONTHS[month - 1]} ${toPersianDigits(String(year))}`;
}

export function faRelative(value: string): string {
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));

  if (minutes < 1) return "همین حالا";
  if (minutes < 60) return `${faNumber(minutes)} دقیقه پیش`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${faNumber(hours)} ساعت پیش`;

  const days = Math.round(hours / 24);
  if (days === 1) return "دیروز";
  if (days < 7) return `${faNumber(days)} روز پیش`;
  return faShortDate(value);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "؟";
  if (parts.length === 1) return parts[0].slice(0, 1);
  return `${parts[0].slice(0, 1)}${parts[parts.length - 1].slice(0, 1)}`;
}
