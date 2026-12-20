// Short default answers for prompting-studio list tools. Pure functions so tests can pin the shape
// (tests/mcp-compact.test.ts). Each tool keeps a `detail: true` escape hatch for the full JSON.

const fold = (s) =>
  String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/\s+/g, " ").trim();

const DEFAULT_STATE = "Mặc định";
const when = (iso) => String(iso ?? "").slice(0, 16).replace("T", " ");

/**
 * studio_list_screens. Default: newest version of each app × page × state × device, one line each:
 * `id | name | state | device | by | YYYY-MM-DD HH:MM[ | review n/5]`. `name` matches page or state
 * loosely (no diacritics); if it matches nothing, the answer lists the page names that exist.
 */
export function compactScreens(screens, { name, limit = 40, all = false } = {}) {
  const sorted = [...screens].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const want = fold(name);
  const matched = want ? sorted.filter((s) => fold(s.name).includes(want) || fold(s.state).includes(want)) : sorted;
  if (want && matched.length === 0) {
    const names = [...new Set(sorted.map((s) => s.name))];
    return { text: `Không có màn nào khớp "${name}". Các trang đang có: ${names.join(", ")}`, count: 0 };
  }
  const seen = new Set();
  const picked = all
    ? matched
    : matched.filter((s) => {
        const key = [s.app, s.name, s.state || "", s.device].join("\u0000");
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  const shown = picked.slice(0, limit);
  const lines = shown.map((s) =>
    [s.id, s.name, s.state || DEFAULT_STATE, s.device, s.by ?? "", when(s.createdAt), ...(s.review?.score ? [`review ${s.review.score}/5`] : [])].join(" | "),
  );
  const head = [
    `${shown.length}/${picked.length} màn${all ? "" : " (bản mới nhất mỗi trang × trạng thái × thiết bị)"}`,
    picked.length > shown.length ? `thêm limit để xem tiếp` : "",
    "id | name | state | device | by | lúc",
  ].filter(Boolean);
  return { text: [...head, ...lines].join("\n"), count: shown.length };
}

/** studio_coverage. Default: summary + only what is still missing. */
export function compactCoverage(cov) {
  const missingBranches = (cov.flows ?? []).flatMap((f) =>
    (f.branches ?? [])
      .filter((b) => b.status !== "complete")
      .map((b) => `${f.name} › ${b.num} ${b.state || b.patternBranch}: ${b.status}, thiếu ${(b.missingDevices ?? []).join(", ") || "-"}`),
  );
  const missingStates = (cov.pages ?? []).flatMap((p) =>
    (p.states ?? [])
      .filter((s) => (s.missingDevices ?? []).length > 0)
      .map((s) => `${p.name} › ${s.state || DEFAULT_STATE}: thiếu ${s.missingDevices.join(", ")}`),
  );
  const s = cov.summary ?? {};
  return [
    `${cov.app}: nhánh luồng ${s.completeBranches ?? 0}/${s.totalBranches ?? 0} đủ (${s.branchCoveragePercent ?? 0}%), ${s.totalPages ?? 0} trang, ${s.totalCapturedScreens ?? 0} ảnh. Thiết bị: ${(cov.devices ?? []).join(", ")}`,
    missingBranches.length ? `Nhánh luồng còn thiếu (${missingBranches.length}):\n${missingBranches.join("\n")}` : "Nhánh luồng: đủ hết.",
    missingStates.length ? `Trạng thái còn thiếu thiết bị (${missingStates.length}):\n${missingStates.join("\n")}` : "Trạng thái đã chụp: đủ thiết bị.",
    "detail: true để lấy ma trận đầy đủ kèm id ảnh.",
  ].join("\n");
}

/**
 * studio_review_queue. Default: one line per task; change requests and answered questions in full
 * (they are what the agent acts on). `id` returns one task with its approved file names.
 */
export function compactQueue(tasks, { project } = {}) {
  const want = fold(project);
  const list = want ? tasks.filter((t) => fold(t.project).includes(want)) : tasks;
  if (list.length === 0) return want ? `Không có mockup nào của dự án "${project}".` : "Không có mockup nào.";
  return list
    .map((t) => {
      const head = `${t.id} | ${t.name} | ${t.project ?? "-"} | ${t.status} | duyệt ${t.approvedFiles.length}/${t.fileCount} file`;
      const extra = [
        ...t.requests.map((r) => `  yêu cầu: ${typeof r === "string" ? r : r.text ?? JSON.stringify(r)}`),
        ...t.answers.map((a) => `  đã trả lời: ${a.question} → ${a.answer}`),
      ];
      return [head, ...extra].join("\n");
    })
    .join("\n");
}
