export interface Guardrail {
  id: string;
  label: string;
  en: string;
  vi: string;
}

export const GUARDRAILS: Guardrail[] = [
  { id: "no-new-deps", vi: "Không thêm thư viện phụ thuộc.", label: "Không thêm thư viện", en: "Do not add new dependencies." },
  { id: "keep-api", vi: "Giữ nguyên `API` công khai, tuyến đường và lược đồ dữ liệu.", label: "Giữ nguyên API/schema", en: "Do not change public APIs, routes, or data schemas." },
  { id: "scoped-files", vi: "Chỉ sửa tệp liên quan trực tiếp, giữ các thay đổi tái cấu trúc ngoài phạm vi.", label: "Chỉ sửa file liên quan", en: "Only touch files directly related to this change; no drive-by refactors." },
  { id: "keep-style", vi: "Giữ nguyên `design tokens`, khoảng cách và kiểu chữ.", label: "Giữ design hiện tại", en: "Preserve the existing design tokens, spacing, and typography." },
  { id: "mobile", vi: "Hỗ trợ và kiểm thử cả điện thoại rộng từ 360px và máy tính.", label: "Mobile-first", en: "Must work on mobile (≥360px wide) and desktop; test both." },
  { id: "a11y", vi: "Hỗ trợ bàn phím, `ARIA` và `prefers-reduced-motion`.", label: "Trợ năng & reduced motion", en: "Keep keyboard/ARIA accessibility and respect prefers-reduced-motion." },
];

export const DEFAULT_GUARDRAILS = ["no-new-deps", "scoped-files"];

export function guardrailText(ids: string[]): string[] {
  return ids
    .map((id) => GUARDRAILS.find((g) => g.id === id)?.en ?? id)
    .filter((s): s is string => Boolean(s && s.trim()));
}
