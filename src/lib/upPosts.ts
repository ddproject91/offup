export type UpCategory = "brand_sale" | "timesale" | "new" | "groupbuy";

export const UP_CATEGORY_LABEL: Record<UpCategory, string> = {
  brand_sale: "온라인 브랜드 세일",
  timesale: "온라인 타임 특가",
  new: "NEW 브랜드 · NEW 상품",
  groupbuy: "공동구매",
};

// Short form for card badges, where the full label above wraps awkwardly.
export const UP_CATEGORY_SHORT_LABEL: Record<UpCategory, string> = {
  brand_sale: "브랜드세일",
  timesale: "타임특가",
  new: "NEW",
  groupbuy: "공동구매",
};

export const UP_CATEGORY_OPTIONS: { value: UpCategory; label: string }[] = [
  { value: "brand_sale", label: "온라인 브랜드 세일" },
  { value: "timesale", label: "온라인 타임 특가" },
  { value: "new", label: "NEW 브랜드 · NEW 상품" },
  { value: "groupbuy", label: "공동구매" },
];

export interface UpPost {
  id: string;
  title: string;
  category: UpCategory | null;
  tag: string | null;
  description: string | null;
  link_url: string | null;
  post_date: string | null;
  image_url: string | null;
  starts_at: string | null;
  ends_at: string | null;
  published: boolean;
}

export function fmtPostDate(d: string | null): string {
  if (!d) return "";
  const [, m, day] = d.split("-");
  return `${Number(m)}.${Number(day)}`;
}

export function fmtDateTime(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getMonth() + 1}.${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fmtPeriodRange(start: string | null, end: string | null): string {
  if (start && end) return `${fmtDateTime(start)} ~ ${fmtDateTime(end)}`;
  if (start) return `${fmtDateTime(start)} 시작`;
  if (end) return `${fmtDateTime(end)}까지`;
  return "";
}

// <input type="datetime-local"> works in local time with no timezone suffix,
// while Supabase stores/returns UTC ISO strings — convert between the two.
export function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDatetimeLocalValue(v: string): string | null {
  if (!v) return null;
  const d = new Date(v);
  if (isNaN(d.getTime())) return null;
  return d.toISOString();
}
