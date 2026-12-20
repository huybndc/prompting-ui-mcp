import { getTemplate } from "@/data/templates";

export interface IdeaDraft {
  productType: string;
  audience: string;
  device: string;
  templateId: string;
  coreProblem: string;
}

export const IDEA_PRODUCT_TYPES = [
  "Web app",
  "Dashboard nội bộ",
  "Công cụ dev / AI",
  "Landing giới thiệu",
  "Không gian ghi chép",
] as const;

export const IDEA_AUDIENCES = [
  "Cá nhân (chính mình)",
  "Nhóm nhỏ / nội bộ",
  "Lập trình viên",
  "Người dùng phổ thông",
] as const;

export const IDEA_DEVICES = [
  "Desktop trước",
  "Desktop + Mobile",
  "iPad + Desktop",
  "Mobile trước",
] as const;

export const IDEA_PROBLEM_STARTERS = [
  "Quản lý nhiều phiên Coding Agent song song không bị rối",
  "Ghi chép bài giảng và tra cứu nhanh bằng tiếng Việt",
  "Theo dõi tiến độ dự án và duyệt ảnh UI tập trung",
] as const;

export const DEFAULT_IDEA_DRAFT: IdeaDraft = {
  productType: IDEA_PRODUCT_TYPES[0],
  audience: IDEA_AUDIENCES[0],
  device: IDEA_DEVICES[0],
  templateId: "braun-silver",
  coreProblem: "",
};

/**
 * Turn 5-axis raw idea selections into a structured Vietnamese prompt
 * tailored for the `Lên plan` (`architect`) angle before coding.
 */
export function buildIdeaPrompt(draft: IdeaDraft): { text: string; specimenIds: string[] } {
  const tpl = getTemplate(draft.templateId);
  const problem = draft.coreProblem.trim() || "Giải quyết gọn một luồng công việc lặp lại hằng ngày";

  const lines = [
    `Lọc ý tưởng và lập kế hoạch từ 0→1 cho một ${draft.productType.toLowerCase()}.`,
    `Vấn đề cốt lõi cần giải quyết: ${problem}.`,
    `Đối tượng dùng chính: ${draft.audience}. Ưu tiên thiết bị: ${draft.device}.`,
  ];

  if (tpl) {
    lines.push(
      `Gu thiết kế tham chiếu: ${tpl.name} (${tpl.tagline}) — ${tpl.promptHint}`,
    );
  }

  lines.push(
    "Yêu cầu bước này: đề xuất cấu trúc màn hình tối giản (MVP 1–2 màn chính), 2–3 phương án kiến trúc kèm ưu/nhược điểm và chọn 1 phương án gọn nhất trước khi viết code.",
  );

  return {
    text: lines.join("\n"),
    specimenIds: tpl?.specimens ?? [],
  };
}
