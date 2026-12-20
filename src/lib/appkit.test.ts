import { describe, expect, it } from "vitest";
import {
  addScreen,
  blockInsertAt,
  buildAppPrompt,
  createBlock,
  dropGap,
  duplicateBlock,
  FORGE_INPUT_LIMIT,
  forgePrompt,
  getKit,
  insertBlock,
  insertBlockAfter,
  KITS,
  kitFlows,
  moveBlock,
  navItems,
  removeBlock,
  removeBlockAt,
  removeScreen,
  renameScreen,
  resolveAppKitShortcut,
  resolveRestoredScreenIndex,
  SCREEN_NAME_MAX,
  setBlockProp,
  shiftBlock,
  type AppKitShortcutInput,
  type Kit,
} from "./appkit";
import { BLOCK_TYPES, BLOCKS, BLOCK_GROUPS, isLinkProp, parseRings, renderBlock } from "./appkit-blocks";
import { EMPTY_APPKIT, isKitEdited, parseAppKit, resetKit, resolveKit, restoreKitScreens, saveKit } from "./appkit-storage";
import { applyPreset, customizeTheme, DEFAULT_THEME, onColor, PRESET_NAMES, presetForTemplate, sanitizeTheme, themeVars } from "./appkit-theme";
import { DESIGN_TEMPLATES } from "@/data/templates";

const saas = getKit("saas")!;
const types = (kit: Kit, screen = 1) => kit.screens[screen].blocks.map((x) => x.type);
const DASH = ["head", "kpis", "chart", "table"];

describe("library", () => {
  it("ships 29 kits for web and phone, and 16 gu", () => {
    expect(KITS).toHaveLength(29);
    expect(new Set(KITS.map((k) => k.platform))).toEqual(new Set(["web", "phone"]));
    expect(PRESET_NAMES).toHaveLength(16);
  });

  it("maps every old Template to a Gu so ?template= links still open one", () => {
    for (const t of DESIGN_TEMPLATES) expect(PRESET_NAMES, t.id).toContain(presetForTemplate(t.id));
    expect(presetForTemplate("nope")).toBeUndefined();
  });

  it("describes every block with a group, a name, default props and a render", () => {
    expect(BLOCK_TYPES).toHaveLength(96);
    for (const type of BLOCK_TYPES) {
      const def = BLOCKS[type];
      expect(BLOCK_GROUPS).toContain(def.group);
      expect(def.name).toBeTruthy();
      expect(renderBlock(createBlock(type))).toMatch(/^<div/);
    }
  });

  it("points `uses` only at the base kit of the same platform", () => {
    for (const kit of KITS) for (const id of kit.uses ?? []) expect(id, kit.id).toBe(`base-${kit.platform}`);
  });

  it("links only to screens that exist", () => {
    for (const kit of KITS) {
      const ids = kit.screens.map((s) => s.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const block of kit.screens.flatMap((s) => s.blocks)) {
        if (block.props.to) expect(ids).toContain(block.props.to);
      }
    }
  });

  it("escapes typed text and link targets in the preview", () => {
    const attack = `"><img src=x onerror=alert(1)>`;
    for (const type of BLOCK_TYPES) {
      const props = Object.fromEntries(Object.entries(BLOCKS[type].props).filter(([, v]) => typeof v === "string").map(([k]) => [k, attack]));
      expect(renderBlock({ type, props })).not.toContain("<img");
    }
  });

  it("marks the clickable element with its target screen", () => {
    expect(renderBlock(createBlock("head", { to: "list" }))).toContain('data-go="list"');
    expect(renderBlock(createBlock("head"))).not.toContain("data-go");
  });

  it("keeps numeric props inside the sample data", () => {
    expect(createBlock("kpis", { count: 9 }).props.count).toBe(4);
    expect(createBlock("table", { rows: 0 }).props.rows).toBe(1);
  });
});

describe("block edits", () => {
  it("adds a block at the drop gap without touching the original kit", () => {
    const { kit, index } = insertBlock(saas, 1, 2, "banner");
    expect(index).toBe(2);
    expect(types(kit)).toEqual(["head", "kpis", "banner", "chart", "table"]);
    expect(types(saas)).toEqual(DASH);
    expect(types(insertBlock(saas, 1, 99, "banner").kit).at(-1)).toBe("banner");
  });

  it("moves a block down and up to the gap it was dropped in", () => {
    const down = moveBlock(saas, 1, 0, 3);
    expect(types(down.kit)).toEqual(["kpis", "chart", "head", "table"]);
    expect(down.index).toBe(2);
    const up = moveBlock(saas, 1, 3, 0);
    expect(types(up.kit)).toEqual(["table", "head", "kpis", "chart"]);
    expect(up.index).toBe(0);
  });

  it("keeps the order when dropped on either side of itself", () => {
    expect(moveBlock(saas, 1, 1, 1).kit).toBe(saas);
    expect(moveBlock(saas, 1, 1, 2).kit).toBe(saas);
  });

  it("swaps with the neighbour and stops at the ends", () => {
    expect(types(shiftBlock(saas, 1, 1, 1).kit)).toEqual(["head", "chart", "kpis", "table"]);
    expect(types(shiftBlock(saas, 1, 1, -1).kit)).toEqual(["kpis", "head", "chart", "table"]);
    expect(shiftBlock(saas, 1, 0, -1)).toEqual({ kit: saas, index: 0 });
    expect(shiftBlock(saas, 1, 3, 1)).toEqual({ kit: saas, index: 3 });
  });

  it("duplicates with its own props and removes", () => {
    const copy = duplicateBlock(saas, 1, 3);
    expect(types(copy.kit)).toEqual([...DASH, "table"]);
    const edited = setBlockProp(copy.kit, 1, 4, "rows", 1).kit;
    expect(edited.screens[1].blocks[3].props.rows).toBe(3);
    const removed = removeBlock(saas, 1, 0);
    expect(types(removed.kit)).toEqual(["kpis", "chart", "table"]);
    expect(removed.index).toBeNull();
  });

  it("ignores indexes that do not exist", () => {
    expect(removeBlock(saas, 1, 9).kit).toBe(saas);
    expect(moveBlock(saas, 9, 0, 1).kit).toBe(saas);
    expect(insertBlock(saas, 9, 0, "head").kit).toBe(saas);
  });

  it("adds an empty screen with a free id", () => {
    const once = addScreen(saas);
    expect(once.screenIndex).toBe(5);
    expect(once.kit.screens[5]).toMatchObject({ name: "Màn mới 6", chrome: true, blocks: [] });
    const twice = addScreen(once.kit);
    expect(new Set(twice.kit.screens.map((s) => s.id)).size).toBe(7);
  });

  it("renames a screen cleanly without mutating the original kit", () => {
    const renamed = renameScreen(saas, 1, "  Báo cáo tuần  ");
    expect(renamed.screenIndex).toBe(1);
    expect(renamed.kit.screens[1].name).toBe("Báo cáo tuần");
    expect(saas.screens[1].name).toBe("Tổng quan");
    expect(buildAppPrompt(renamed.kit, DEFAULT_THEME)).toContain("2. Báo cáo tuần:");
    expect(kitFlows(renamed.kit)).toContain("Đăng nhập → Báo cáo tuần (Đăng nhập)");

    const capped = renameScreen(saas, 1, "a".repeat(120));
    expect(capped.kit.screens[1].name).toHaveLength(SCREEN_NAME_MAX);

    expect(renameScreen(saas, 1, "   ").kit).toBe(saas);
    expect(renameScreen(saas, 1, "Tổng quan").kit).toBe(saas);
    expect(renameScreen(saas, 99, "Không tồn tại").kit).toBe(saas);
  });

  it("removes a screen, clears links pointing to it, and keeps the active index valid", () => {
    // `detail` is linked from dash.table (screen 1), list.head (screen 2), and list.table (screen 2) = 3 links.
    const removed = removeScreen(saas, 3, 1);
    expect(removed.removed?.id).toBe("detail");
    expect(removed.clearedLinks).toBe(3);
    expect(removed.screenIndex).toBe(1);
    expect(removed.kit.screens.map((s) => s.id)).toEqual(["login", "dash", "list", "settings"]);
    // Cleared links to `detail`, kept unrelated links (`dash -> list`, `login -> dash`).
    expect(removed.kit.screens[1].blocks[3].props.to).toBe("");
    expect(removed.kit.screens[1].blocks[0].props.to).toBe("list");
    expect(removed.kit.screens[2].blocks[0].props.to).toBe("");
    expect(removed.kit.screens[2].blocks[3].props.to).toBe("");
    // Original kit untouched.
    expect(saas.screens[1].blocks[3].props.to).toBe("detail");

    // Removing a screen before the active one shifts active index left.
    expect(removeScreen(saas, 0, 2).screenIndex).toBe(1);
    // Removing the active last screen steps back to the new last screen.
    expect(removeScreen(saas, 4, 4).screenIndex).toBe(3);
    // Out-of-range index is ignored.
    expect(removeScreen(saas, 9, 1)).toEqual({ kit: saas, screenIndex: 1, removed: null, clearedLinks: 0 });
  });

  it("refuses to remove the last remaining screen", () => {
    const single: Kit = { ...saas, screens: [saas.screens[0]] };
    const result = removeScreen(single, 0, 0);
    expect(result).toEqual({ kit: single, screenIndex: 0, removed: null, clearedLinks: 0 });
  });

  it("picks the matching screen or falls back to the first when restoring", () => {
    expect(resolveRestoredScreenIndex(saas, "detail")).toBe(3);
    expect(resolveRestoredScreenIndex(saas, "s6")).toBe(0);
    expect(resolveRestoredScreenIndex(saas, undefined)).toBe(0);
  });

  it("finds the gap under the pointer", () => {
    expect(dropGap([10, 30, 50], 5)).toBe(0);
    expect(dropGap([10, 30, 50], 31)).toBe(2);
    expect(dropGap([10, 30, 50], 80)).toBe(3);
    expect(dropGap([], 80)).toBe(0);
  });

  it("inserts a block right below the selected block or at the end when nothing is selected", () => {
    expect(blockInsertAt(4, 1)).toBe(2);
    expect(blockInsertAt(4, 3)).toBe(4);
    expect(blockInsertAt(4, null)).toBe(4);
    expect(blockInsertAt(0, null)).toBe(0);
    expect(blockInsertAt(4, 99)).toBe(4);
    expect(blockInsertAt(4, -1)).toBe(4);

    // Selected index 1 (`kpis`) -> inserts `banner` at index 2 and selects 2.
    const below = insertBlockAfter(saas, 1, 1, "banner");
    expect(below.index).toBe(2);
    expect(types(below.kit)).toEqual(["head", "kpis", "banner", "chart", "table"]);
    expect(types(saas)).toEqual(DASH);

    // Nothing selected -> appends to the end and selects the new last index.
    const appended = insertBlockAfter(saas, 1, null, "banner");
    expect(appended.index).toBe(4);
    expect(types(appended.kit)).toEqual([...DASH, "banner"]);

    // Empty screen -> inserts at 0 and selects 0.
    const withEmpty = addScreen(saas);
    const first = insertBlockAfter(withEmpty.kit, withEmpty.screenIndex, null, "head");
    expect(first.index).toBe(0);
    expect(types(first.kit, withEmpty.screenIndex)).toEqual(["head"]);
  });

  it("returns the removed block so Delete can offer 6s Undo", () => {
    const res = removeBlockAt(saas, 1, 2);
    expect(res.removed?.type).toBe("chart");
    expect(res.index).toBeNull();
    expect(types(res.kit)).toEqual(["head", "kpis", "table"]);
    expect(removeBlockAt(saas, 1, 99)).toEqual({ kit: saas, index: null, removed: null });

    // Undoing back to an untouched base kit clears edits cleanly.
    const saved = saveKit(EMPTY_APPKIT, res.kit);
    expect(isKitEdited(saved, "saas")).toBe(true);
    const undone = restoreKitScreens(saved, "saas", null);
    expect(isKitEdited(undone, "saas")).toBe(false);
    expect(resolveKit(undone, "saas")).toBe(saas);
  });
});

describe("keyboard shortcuts", () => {
  const base: AppKitShortcutInput = {
    key: "",
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    repeat: false,
    mode: "edit",
    selected: 1,
    confirmReset: false,
    inInput: false,
    inPaletteBlock: false,
    tabbedOnButton: false,
  };

  it("moves the selected block with Alt+ArrowUp/Down only in edit mode", () => {
    expect(resolveAppKitShortcut({ ...base, key: "ArrowUp", altKey: true })).toEqual({ type: "move-block", delta: -1 });
    expect(resolveAppKitShortcut({ ...base, key: "ArrowDown", altKey: true })).toEqual({ type: "move-block", delta: 1 });
    expect(resolveAppKitShortcut({ ...base, key: "ArrowUp", altKey: true, selected: null })).toBeNull();
    expect(resolveAppKitShortcut({ ...base, key: "ArrowUp", altKey: true, mode: "play" })).toBeNull();
    expect(resolveAppKitShortcut({ ...base, key: "ArrowLeft", altKey: true })).toBeNull();
  });

  it("deletes the selected block with Delete/Backspace only in edit mode", () => {
    expect(resolveAppKitShortcut({ ...base, key: "Delete" })).toEqual({ type: "delete-block" });
    expect(resolveAppKitShortcut({ ...base, key: "Backspace" })).toEqual({ type: "delete-block" });
    expect(resolveAppKitShortcut({ ...base, key: "Delete", selected: null })).toBeNull();
    expect(resolveAppKitShortcut({ ...base, key: "Delete", mode: "play" })).toBeNull();
  });

  it("keeps Enter on library blocks and tabbed buttons instead of sending to Forge", () => {
    expect(resolveAppKitShortcut({ ...base, key: "Enter", inPaletteBlock: true })).toBeNull();
    expect(resolveAppKitShortcut({ ...base, key: "Enter", tabbedOnButton: true })).toBeNull();
    expect(resolveAppKitShortcut({ ...base, key: "Enter", confirmReset: true })).toBeNull();
    expect(resolveAppKitShortcut({ ...base, key: "Enter", repeat: true })).toBeNull();
    expect(resolveAppKitShortcut({ ...base, key: "Enter" })).toEqual({ type: "send-to-forge" });
  });

  it("switches screens, dismisses reset confirm, and stays silent inside inputs or Ctrl/Meta combos", () => {
    expect(resolveAppKitShortcut({ ...base, key: "ArrowLeft" })).toEqual({ type: "prev-screen" });
    expect(resolveAppKitShortcut({ ...base, key: "ArrowRight" })).toEqual({ type: "next-screen" });
    expect(resolveAppKitShortcut({ ...base, key: "Escape", confirmReset: true })).toEqual({ type: "dismiss-reset" });
    expect(resolveAppKitShortcut({ ...base, key: "Delete", inInput: true })).toBeNull();
    expect(resolveAppKitShortcut({ ...base, key: "ArrowUp", altKey: true, inInput: true })).toBeNull();
    expect(resolveAppKitShortcut({ ...base, key: "Enter", ctrlKey: true })).toBeNull();
  });
});

describe("navigation", () => {
  it("skips the sign-in screen", () => {
    expect(navItems(saas, 1).map((n) => n.target)).toEqual(["dash", "list", "detail", "settings"]);
    expect(navItems(saas, 2).findIndex((n) => n.active)).toBe(1);
  });

  it("highlights the entry that leads to the current screen", () => {
    const docs = getKit("docs")!;
    expect(navItems(docs, 1).find((n) => n.active)?.target).toBe("index");
  });
});

describe("gu", () => {
  it("applies a preset and drops its name once customised", () => {
    const linear = applyPreset(DEFAULT_THEME, "Linear");
    expect(linear).toMatchObject({ preset: "Linear", neutral: "dark", accent: "#5e6ad2", radius: 8 });
    expect(applyPreset(linear, "nope")).toBe(linear);
    expect(customizeTheme(linear, { radius: 20 })).toEqual({ ...linear, preset: "", radius: 20 });
  });

  it("rejects unusable values", () => {
    const bad = customizeTheme(DEFAULT_THEME, { accent: "red;}body{", radius: 999 });
    expect(bad.accent).toBe(DEFAULT_THEME.accent);
    expect(bad.radius).toBe(24);
    expect(sanitizeTheme({ neutral: "__proto__", font: "Comic" })).toMatchObject({ neutral: "cool", font: "Jakarta" });
    expect(sanitizeTheme(null)).toEqual(DEFAULT_THEME);
  });

  it("turns into preview variables with a readable label colour", () => {
    expect(themeVars(applyPreset(DEFAULT_THEME, "Linear"))).toMatchObject({ "--a-bg": "#0f1012", "--a-r": "8px", "--a-on": "#ffffff", colorScheme: "dark" });
    expect(onColor("#facc15")).toBe("#111111");
  });
});

describe("prompt", () => {
  it("writes the four layers for the whole app", () => {
    const text = buildAppPrompt(saas, DEFAULT_THEME);
    expect(text.match(/^## \d\. .+$/gm)).toEqual(["## 1. Intent", "## 2. UI & Motion Specs", "## 3. Scope & Guardrails", "## 4. Verification"]);
    expect(text).toContain("Dựng saas dashboard (Web app), web 1280×720, 5 màn.");
    expect(text).toContain("Gu: Stripe · nền #f6f9fc · chữ #0a2540");
    expect(text).toContain("Nhấn #635bff · bo 10px · chữ Jakarta / tiêu đề Jakarta");
    expect(text).toContain("Bố cục: thanh bên trái");
    expect(text).toContain("1. Đăng nhập: Đăng nhập\n");
    expect(text).toContain("  Đăng nhập → Tổng quan (Đăng nhập)");
    expect(text).toContain('"SaaS dashboard" gu Stripe');
  });

  it("follows theme, block, wording and screen edits", () => {
    let kit = insertBlock(saas, 1, 0, "banner").kit;
    kit = setBlockProp(kit, 1, 1, "title", "Bảng điều khiển").kit;
    kit = addScreen(kit).kit;
    const text = buildAppPrompt(kit, customizeTheme(DEFAULT_THEME, { radius: 2 }));
    expect(text).toContain("Gu: tuỳ chỉnh");
    expect(text).toContain("bo 2px");
    expect(text).toContain('2. Tổng quan: Thông báo → Tiêu đề trang (Tiêu đề: "Bảng điều khiển") → Chỉ số');
    expect(text).toContain("Bảng (Số dòng: 3)");
    expect(text).toContain("6. Màn mới 6: (trống)");
    expect(text).toContain('Tiêu đề trang (Tiêu đề: "Cài đặt"; Nút: không có)');
    expect(text).toContain("Chụp 6 màn");
  });

  it("lists a flow only while there is something to click", () => {
    const emptied = setBlockProp(saas, 1, 0, "button", "").kit;
    expect(kitFlows(saas)).toContain("Tổng quan → Dự án (Tiêu đề trang)");
    expect(kitFlows(emptied)).not.toContain("Tổng quan → Dự án (Tiêu đề trang)");
  });

  it("says so when nothing is connected", () => {
    expect(buildAppPrompt(getKit("social")!, DEFAULT_THEME)).toContain("  (chưa nối)");
  });

  it("fits every shipped kit into Forge, and shortens an oversized one", () => {
    for (const kit of KITS) expect(forgePrompt(kit, DEFAULT_THEME)).toMatchObject({ shortened: false, overLimit: false });
    let big = saas;
    for (let i = 0; i < 25; i++) big = setBlockProp(insertBlock(big, 1, 0, "banner").kit, 1, 0, "text", "x".repeat(200)).kit;
    const result = forgePrompt(big, DEFAULT_THEME);
    expect(result).toMatchObject({ shortened: true, overLimit: false });
    expect(result.text.length).toBeLessThanOrEqual(FORGE_INPUT_LIMIT);
    for (let i = 0; i < 400; i++) big = insertBlock(big, 1, 0, "banner").kit;
    expect(forgePrompt(big, DEFAULT_THEME).overLimit).toBe(true);
  });
});

describe("storage", () => {
  it("brings back edited kits and the gu", () => {
    const edited = insertBlock(saas, 1, 0, "banner").kit;
    const data = saveKit({ ...EMPTY_APPKIT, theme: applyPreset(DEFAULT_THEME, "Arcade") }, edited);
    const back = parseAppKit(JSON.stringify(data));
    expect(back).toEqual(data);
    expect(resolveKit(back, "saas")).toEqual(edited);
    expect(resolveKit(back, "shop")).toBe(getKit("shop"));
    expect(resolveKit(back, "nope")).toBeUndefined();
  });

  it("survives broken or hand-edited storage", () => {
    for (const raw of [null, "", "{oops", "42", "null"]) expect(parseAppKit(raw)).toEqual(EMPTY_APPKIT);
    const back = parseAppKit(
      JSON.stringify({
        edits: {
          saas: [
            { id: "a", name: "A", blocks: [{ type: "nope" }, { type: "constructor" }, { type: "head", props: { title: 5, to: "gone" } }] },
            { id: "a", name: "trùng id", blocks: [] },
            null,
          ],
          shop: [],
          ghost: [{ id: "x", name: "X", blocks: [] }],
        },
      }),
    );
    expect(Object.keys(back.edits)).toEqual(["saas"]);
    expect(back.edits.saas).toEqual([{ id: "a", name: "A", chrome: true, blocks: [createBlock("head")] }]);
  });

  it("resets only the target kit and restores screens for Undo", () => {
    const shop = getKit("shop")!;
    const editedSaas = addScreen(saas).kit;
    const editedShop = renameScreen(shop, 0, "Cửa hàng chính").kit;
    const customTheme = applyPreset(DEFAULT_THEME, "Linear");
    let data = saveKit(saveKit({ ...EMPTY_APPKIT, theme: customTheme }, editedSaas), editedShop);

    expect(isKitEdited(data, "saas")).toBe(true);
    expect(isKitEdited(data, "shop")).toBe(true);
    expect(isKitEdited(data, "bank")).toBe(false);

    // Resetting an untouched kit is a no-op.
    expect(resetKit(data, "bank")).toBe(data);

    // Resetting saas keeps shop edits and theme intact.
    const afterReset = resetKit(data, "saas");
    expect(isKitEdited(afterReset, "saas")).toBe(false);
    expect(resolveKit(afterReset, "saas")).toBe(saas);
    expect(isKitEdited(afterReset, "shop")).toBe(true);
    expect(afterReset.theme).toEqual(customTheme);

    // Undo restores exact edited screens.
    const undoneReset = restoreKitScreens(afterReset, "saas", editedSaas.screens);
    expect(isKitEdited(undoneReset, "saas")).toBe(true);
    expect(resolveKit(undoneReset, "saas")).toEqual(editedSaas);

    // Undo back to untouched base kit clears edited flag cleanly.
    data = saveKit(EMPTY_APPKIT, removeScreen(saas, 3).kit);
    const undoneFresh = restoreKitScreens(data, "saas", null);
    expect(isKitEdited(undoneFresh, "saas")).toBe(false);
    expect(resolveKit(undoneFresh, "saas")).toBe(saas);
  });
});

describe("approved kits: Chat AI, Học tập, Điều phối agent, Ghi âm và phụ đề", () => {
  it("ships Chat AI with 5 screens, 5 new blocks, and empty/loading/error states", () => {
    const kit = getKit("chat")!;
    expect(kit).toMatchObject({ name: "Chat AI", category: "Trợ lý AI", platform: "web", layout: "side" });
    expect(kit.screens.map((s) => s.id)).toEqual(["new", "chat", "threads", "voice", "error"]);
    const used = new Set(kit.screens.flatMap((s) => s.blocks.map((b) => b.type)));
    for (const type of ["chatBubbles", "chatStream", "chatAttach", "chatVoice", "chatThreads", "empty", "skeleton", "error"] as const) {
      expect(used).toContain(type);
    }
    expect(renderBlock(createBlock("chatVoice", { status: "Đang ghi âm · 00:14" }))).toContain("ak-voice-live");
    expect(renderBlock(createBlock("chatVoice"))).toContain("ak-composer");
    expect(renderBlock(createBlock("chatAttach", { count: 3 }))).toContain("ak-dropzone");
    expect(kitFlows(kit).length).toBeGreaterThanOrEqual(5);
    expect(forgePrompt(kit, DEFAULT_THEME)).toMatchObject({ shortened: false, overLimit: false });
  });

  it("ships Học tập with 7 screens, 5 new blocks, and empty/loading/error states", () => {
    const kit = getKit("study")!;
    expect(kit).toMatchObject({ name: "Học tập", category: "Giáo dục", platform: "web", layout: "side" });
    expect(kit.screens.map((s) => s.id)).toEqual(["overview", "flashcard", "quiz", "exam", "progress", "result", "states"]);
    const used = new Set(kit.screens.flatMap((s) => s.blocks.map((b) => b.type)));
    for (const type of ["timer", "subjects", "flashcard", "quiz", "exam", "empty", "skeleton", "error"] as const) {
      expect(used).toContain(type);
    }
    expect(renderBlock(createBlock("timer", { mode: "Đếm ngược 60p" }))).toContain("ak-timer-compact");
    expect(renderBlock(createBlock("timer"))).not.toContain("ak-timer-compact");
    expect(kitFlows(kit).length).toBeGreaterThanOrEqual(6);
    expect(forgePrompt(kit, DEFAULT_THEME)).toMatchObject({ shortened: false, overLimit: false });
  });

  it("ships Điều phối agent with 6 screens, 6 new blocks, and empty/loading/error states", () => {
    const kit = getKit("agent")!;
    expect(kit).toMatchObject({ name: "Điều phối agent", category: "Công cụ", platform: "web", layout: "side" });
    expect(kit.screens.map((s) => s.id)).toEqual(["overview", "session", "approvals", "logs", "quota", "states"]);
    const used = new Set(kit.screens.flatMap((s) => s.blocks.map((b) => b.type)));
    for (const type of ["sessions", "approval", "terminal", "agentLog", "diff", "quota", "empty", "skeleton", "error"] as const) {
      expect(used).toContain(type);
    }
    expect(renderBlock(createBlock("approval", { risk: "Rủi ro cao" }))).toContain("ak-is-high");
    expect(renderBlock(createBlock("quota", { count: 4 }))).toContain("repeat(2,1fr)");
    expect(kitFlows(kit).length).toBeGreaterThanOrEqual(6);
    expect(forgePrompt(kit, DEFAULT_THEME)).toMatchObject({ shortened: false, overLimit: false });
  });

  it("ships Ghi âm và phụ đề with 6 screens, 4 new blocks, and empty/loading/error states", () => {
    const kit = getKit("transcript")!;
    expect(kit).toMatchObject({ name: "Ghi âm và phụ đề", category: "Âm thanh", platform: "web", layout: "side" });
    expect(kit.screens.map((s) => s.id)).toEqual(["live", "library", "detail", "summary", "empty", "error"]);
    const used = new Set(kit.screens.flatMap((s) => s.blocks.map((b) => b.type)));
    for (const type of ["waveform", "bilingual", "summary", "recbar", "empty", "skeleton", "error"] as const) {
      expect(used).toContain(type);
    }
    expect(renderBlock(createBlock("waveform", { mode: "Phát lại · 1.25×" }))).toContain("ak-playhead");
    expect(renderBlock(createBlock("waveform", { mode: "Ngắt tín hiệu micro" }))).toContain("ak-flat");
    expect(renderBlock(createBlock("recbar", { status: "Sẵn sàng" }))).toContain("ak-ready");
    expect(renderBlock(createBlock("summary", { count: 4 }))).toContain("ak-sum-todos");
    expect(kitFlows(kit).length).toBeGreaterThanOrEqual(6);
    expect(forgePrompt(kit, DEFAULT_THEME)).toMatchObject({ shortened: false, overLimit: false });
  });
});

describe("approved kits: Ghi chú, Quản lý công việc, Đặt lịch, Quản trị và CRM", () => {
  it("ships Ghi chú with 6 screens, 4 new blocks, and empty/loading/error states", () => {
    const kit = getKit("notes")!;
    expect(kit).toMatchObject({ name: "Ghi chú", category: "Nội dung", platform: "web", layout: "side" });
    expect(kit.screens.map((s) => s.id)).toEqual(["tree", "editor", "canvas", "search", "empty", "sync_err"]);
    const used = new Set(kit.screens.flatMap((s) => s.blocks.map((b) => b.type)));
    for (const type of ["noteTree", "noteEditor", "noteCanvas", "noteSearch", "empty", "skeleton", "error"] as const) {
      expect(used).toContain(type);
    }
    expect(renderBlock(createBlock("noteCanvas", { title: "Nhóm thử", to: "editor" }))).toContain('data-go="editor"');
    expect(kit.shell).toMatchObject({ brand: "Orbit Notes", footByScreen: { sync_err: { tone: "bad" } } });
    const [, offline, pending] = kit.screens[5].blocks.map(renderBlock);
    expect(offline).toContain("<svg");
    expect(pending).toContain("Ghi chú cuộc họp 27/11");
    expect(pending).not.toContain("Đã gửi một tin nhắn");
    expect(renderBlock(kit.screens[4].blocks[2])).toContain("Tóm tắt bài học");
    expect(renderBlock(createBlock("noteSearch", { text: "token" }))).toContain('<span class="ak-mark">token</span>');
    expect(kitFlows(kit).length).toBeGreaterThanOrEqual(6);
    expect(forgePrompt(kit, DEFAULT_THEME)).toMatchObject({ shortened: false, overLimit: false });
  });

  it("ships Quản lý công việc with 6 screens, 3 new blocks, and empty/loading/error states", () => {
    const kit = getKit("tasks")!;
    expect(kit).toMatchObject({ name: "Quản lý công việc", category: "Công cụ", platform: "web", layout: "side" });
    expect(kit.screens.map((s) => s.id)).toEqual(["board", "cal", "timeline", "detail", "empty", "sync"]);
    const used = new Set(kit.screens.flatMap((s) => s.blocks.map((b) => b.type)));
    for (const type of ["kanban", "monthCal", "timeline", "form", "empty", "skeleton", "error"] as const) {
      expect(used).toContain(type);
    }
    expect(renderBlock(createBlock("kanban", { cols: 3 }))).toContain("repeat(3,minmax(0,1fr))");
    expect(renderBlock(createBlock("monthCal", { title: "Tháng 12, 2026" }))).toContain("Tháng 12, 2026");
    expect(renderBlock(createBlock("timeline", { rows: 3 }))).toContain("ak-tl-milestone");
    expect(renderBlock(kit.screens[2].blocks[1])).toContain("Tiến độ Sprint");
    expect(renderBlock(kit.screens[3].blocks[1])).toContain("Việc con & kiểm tra");
    expect(renderBlock(kit.screens[3].blocks[1])).toContain('value="Thiết kế khối Bảng Kanban 4 cột"');
    expect(renderBlock(kit.screens[5].blocks[2])).toContain("ak-sk-kanban");
    expect(kitFlows(kit).length).toBeGreaterThanOrEqual(6);
    expect(forgePrompt(kit, DEFAULT_THEME)).toMatchObject({ shortened: false, overLimit: false });
  });

  it("ships Đặt lịch with 6 screens, top layout, 3 new blocks, and empty/loading/error states", () => {
    const kit = getKit("booking")!;
    expect(kit).toMatchObject({ name: "Đặt lịch", category: "Dịch vụ", platform: "web", layout: "top" });
    expect(kit.screens.map((s) => s.id)).toEqual(["services", "schedule", "confirm", "appointments", "empty", "states"]);
    const used = new Set(kit.screens.flatMap((s) => s.blocks.map((b) => b.type)));
    for (const type of ["serviceCards", "slotPicker", "bookingConfirm", "appointments", "empty", "skeleton", "error"] as const) {
      expect(used).toContain(type);
    }
    expect(renderBlock(createBlock("slotPicker", { to: "confirm" }))).toContain('data-go="confirm"');
    expect(renderBlock(createBlock("bookingConfirm", { badge: "#DL-9999" }))).toContain("#DL-9999");
    expect(renderBlock(createBlock("appointments", { rows: 2 }))).toContain("#DL-2804");
    const services = renderBlock(kit.screens[0].blocks[2]);
    expect(services).toContain("Studio chụp sản phẩm");
    expect(services).not.toContain("Áo khoác gió");
    expect(renderBlock(kit.screens[3].blocks[1])).toContain("Chờ xác nhận");
    expect(renderBlock(kit.screens[5].blocks[2])).toContain("ak-sk-slots");
    expect(renderBlock(createBlock("slotPicker"))).toContain("10:30 – 11:15");
    expect(kitFlows(kit).length).toBeGreaterThanOrEqual(6);
    expect(forgePrompt(kit, DEFAULT_THEME)).toMatchObject({ shortened: false, overLimit: false });
  });

  it("ships Quản trị và CRM with 6 screens, 3 new blocks, and empty/loading/error states", () => {
    const kit = getKit("crm")!;
    expect(kit).toMatchObject({ name: "Quản trị và CRM", category: "Vận hành", platform: "web", layout: "side" });
    expect(kit.screens.map((s) => s.id)).toEqual(["customers", "deals", "reports", "detail", "empty", "sync"]);
    const used = new Set(kit.screens.flatMap((s) => s.blocks.map((b) => b.type)));
    for (const type of ["filterBar", "denseTable", "crmReport", "kpis", "form", "empty", "skeleton", "error"] as const) {
      expect(used).toContain(type);
    }
    expect(renderBlock(createBlock("denseTable", { mode: "Khách hàng" }))).toContain("ak-bulkbar");
    expect(renderBlock(createBlock("denseTable", { mode: "Cơ hội" }))).toContain("ak-prob-bar");
    expect(renderBlock(createBlock("denseTable", { mode: "Báo giá" }))).toContain("BG-2026-88");
    expect(renderBlock(createBlock("crmReport", { to: "deals" }))).toContain("ak-funnel");
    expect(renderBlock(kit.screens[0].blocks[2])).toContain("KH-1015");
    expect(renderBlock(kit.screens[1].blocks[3])).toContain("CH-189");
    expect(renderBlock(kit.screens[2].blocks[1])).toContain("₫41,2tr");
    expect(renderBlock(kit.screens[3].blocks[1])).toContain("Lịch sử tương tác gần đây");
    expect(renderBlock(kit.screens[4].blocks[1])).toContain("Xoá toàn bộ lọc");
    expect(renderBlock(kit.screens[5].blocks[2])).toContain("ak-sk-table");
    expect(createBlock("denseTable", { rows: 99 }).props.rows).toBe(8);
    expect(createBlock("table", { rows: 99 }).props.rows).toBe(5);
    expect(kitFlows(kit).length).toBeGreaterThanOrEqual(6);
    expect(forgePrompt(kit, DEFAULT_THEME)).toMatchObject({ shortened: false, overLimit: false });
  });
});

describe("secondary links", () => {
  const notes = () => getKit("notes")!;

  it("clears every link prop that pointed at a removed screen", () => {
    const at = notes().screens.findIndex((s) => s.id === "tree");
    const { kit, clearedLinks } = removeScreen(notes(), at);
    const links = kit.screens.flatMap((s) => s.blocks.flatMap((b) => Object.entries(b.props).filter(([key]) => isLinkProp(key))));
    expect(clearedLinks).toBeGreaterThan(0);
    expect(links.map(([, value]) => value)).not.toContain("tree");
  });

  it("drops stored links to screens that no longer exist", () => {
    const screens = [{ id: "a", name: "A", blocks: [{ type: "head", props: { to: "a", altTo: "gone", backTo: "gone" } }] }];
    const data = parseAppKit(JSON.stringify({ edits: { notes: screens } }));
    expect(data.edits.notes[0].blocks[0].props).toMatchObject({ to: "a", altTo: "", backTo: "" });
  });

  it("lists a flow for a secondary button only while it is shown", () => {
    const at = notes().screens.findIndex((s) => s.id === "sync_err");
    expect(kitFlows(notes())).toContain("Lỗi đồng bộ → Cây thư mục (Tiêu đề trang)");
    const hidden = setBlockProp(notes(), at, 0, "alt", "").kit;
    expect(kitFlows(hidden)).not.toContain("Lỗi đồng bộ → Cây thư mục (Tiêu đề trang)");
  });

  it("keeps older blocks looking as before when the new props are empty", () => {
    expect(renderBlock(createBlock("head", { title: "A", button: "B" }))).toBe(
      '<div class="ak-head"><h1 class="ak-disp">A</h1><div class="ak-head-acts"><button type="button" class="ak-btn">B</button></div></div>',
    );
    expect(renderBlock(createBlock("search"))).toContain(">Lọc</button>");
    expect(renderBlock(createBlock("banner"))).toContain(">Nâng cấp</button>");
  });
});

describe("approved kits: Nghe nhạc và xem video, Sức khoẻ và thể thao, Bản đồ và giao hàng, Game", () => {
  const html = (id: string, screenId: string) => getKit(id)!.screens.find((s) => s.id === screenId)!.blocks.map(renderBlock).join("");
  const used = (id: string) => new Set(getKit(id)!.screens.flatMap((s) => s.blocks.map((b) => b.type)));
  const fits = (id: string) => {
    expect(kitFlows(getKit(id)!).length).toBeGreaterThanOrEqual(6);
    expect(forgePrompt(getKit(id)!, DEFAULT_THEME)).toMatchObject({ shortened: false, overLimit: false });
  };

  it("ships Nghe nhạc và xem video with 6 web screens, 3 new blocks, and empty/loading/error states", () => {
    const kit = getKit("media")!;
    expect(kit).toMatchObject({ name: "Nghe nhạc và xem video", category: "Giải trí", platform: "web", layout: "side" });
    expect(kit.screens.map((s) => s.id)).toEqual(["home", "player", "playlist", "podcast", "empty", "status"]);
    for (const type of ["player", "playlist", "podcast", "empty", "skeleton", "error"] as const) expect(used("media")).toContain(type);
    expect(kit.shell).toMatchObject({ brand: "Orbit Media", now: { to: "player" } });
    expect(html("media", "player")).toContain('data-view="video"');
    expect(html("media", "player")).toContain("3 mục tiếp theo");
    expect(renderBlock(createBlock("player", { mode: "Âm thanh" }))).toContain('data-view="audio"');
    expect(html("media", "playlist")).toContain("Tín Hiệu Cuối Tuần");
    expect(createBlock("podcast", { rows: 9 }).props.rows).toBe(4);
    expect(html("media", "status")).toContain("Đang đệm luồng phát");
    expect(html("media", "status")).toContain('data-go="playlist"');
    fits("media");
  });

  it("ships Sức khoẻ và thể thao with 6 phone screens, 2 new blocks, and empty/loading/error states", () => {
    const kit = getKit("health")!;
    expect(kit).toMatchObject({ name: "Sức khoẻ và thể thao", category: "Sức khoẻ", platform: "phone", layout: "phone" });
    expect(kit.screens.map((s) => s.id)).toEqual(["today", "workouts", "log_form", "progress", "empty", "states"]);
    for (const type of ["rings", "workoutLog", "week", "chart", "form", "empty", "skeleton", "error"] as const) expect(used("health")).toContain(type);
    expect(html("health", "today")).toContain("<strong>82%</strong>");
    expect(html("health", "progress")).toContain("<strong>94%</strong>");
    expect(html("health", "empty")).toContain("<strong>0%</strong>");
    expect(html("health", "empty")).toContain('class="ak-today"');
    expect(html("health", "workouts")).toContain("Giãn cơ & phục hồi tối");
    expect(html("health", "log_form")).toContain('placeholder="VD: Nhịp thở đều');
    expect(html("health", "states")).toContain("Tự đồng bộ Apple Health");
    fits("health");
  });

  it("reads ring goals written the Vietnamese way and survives broken ones", () => {
    expect(parseRings("A:2.450/2.800 kcal; B:28,4/30 km").map((r) => r.percent)).toEqual([88, 95]);
    expect(parseRings("A:9/3; B:x/0; C").map((r) => r.percent)).toEqual([100, 0, 0]);
    expect(parseRings("a:1/2;b:1/2;c:1/2;d:1/2")).toHaveLength(3);
    expect(renderBlock(createBlock("rings", { metrics: "" }))).toContain("<strong>0%</strong>");
  });

  it("ships Bản đồ và giao hàng with 6 phone screens, 3 new blocks, and empty/loading/error states", () => {
    const kit = getKit("delivery")!;
    expect(kit).toMatchObject({ name: "Bản đồ và giao hàng", category: "Giao nhận", platform: "phone" });
    expect(kit.screens.map((s) => s.id)).toEqual(["map", "book", "track", "orders", "empty", "status"]);
    for (const type of ["map", "rideBooking", "orderTracking", "list", "empty", "skeleton", "error"] as const) expect(used("delivery")).toContain(type);
    expect(html("delivery", "map")).toContain("Đặt ngay");
    expect(html("delivery", "book")).toContain("Keangnam 72");
    expect(html("delivery", "book")).toContain('data-go="status"');
    expect(html("delivery", "track")).toContain("Tài xế · 1,4 km");
    expect(html("delivery", "track")).toContain("Nguyễn Minh Quân");
    expect(html("delivery", "orders")).not.toContain("ak-driver");
    expect(html("delivery", "status")).toContain("Huỷ tìm");
    expect(createBlock("orderTracking", { step: 9 }).props.step).toBe(4);
    fits("delivery");
  });

  it("ships Game, onboarding, trả phí with 6 phone screens, 3 new blocks, and empty/loading/error states", () => {
    const kit = getKit("game")!;
    expect(kit).toMatchObject({ name: "Game, onboarding, trả phí", category: "Trò chơi", platform: "phone" });
    expect(kit.screens.map((s) => s.id)).toEqual(["onboarding", "lobby", "game", "paywall", "empty", "states"]);
    expect(kit.screens.filter((s) => !s.chrome).map((s) => s.id)).toEqual(["onboarding", "game", "paywall"]);
    for (const type of ["onboarding", "gameBoard", "paywall", "banner", "empty", "skeleton", "error"] as const) expect(used("game")).toContain(type);
    const intro = html("game", "onboarding");
    for (const text of ['data-pick="step:2"', "Lật đúng cặp, nhân chuỗi điểm", "Bắt đầu chơi", 'data-go="lobby"', 'data-go="states"']) expect(intro).toContain(text);
    expect(html("game", "game").match(/class="ak-tile /g)).toHaveLength(16);
    expect(renderBlock(createBlock("gameBoard", { cols: 3 })).match(/class="ak-tile /g)).toHaveLength(12);
    expect(html("game", "paywall")).toContain('data-pick="plan:month"');
    expect(html("game", "lobby")).toContain('data-go="paywall"');
    expect(html("game", "states")).toContain("Thử thanh toán lại");
    fits("game");
  });

  it("escapes typed text in the new blocks", () => {
    const attack = '"><img src=x onerror=alert(1)>';
    for (const type of ["player", "playlist", "podcast", "rings", "workoutLog", "map", "rideBooking", "orderTracking", "onboarding", "gameBoard", "paywall"] as const) {
      const props = Object.fromEntries(Object.entries(BLOCKS[type].props).flatMap(([key, value]) => (typeof value === "string" ? [[key, attack]] : [])));
      expect(renderBlock(createBlock(type, props))).not.toContain("<img");
    }
    expect(renderBlock(createBlock("map", { mode: "Theo dõi", pins: "<b>, <i>, <u>" }))).not.toMatch(/<(b|u)>/);
  });

  it("keeps older phone and shared blocks as before when the new props are empty", () => {
    expect(renderBlock(createBlock("week"))).not.toContain("ak-week-dots");
    expect(renderBlock(createBlock("profile"))).toContain("Thành viên từ 11/2026");
    expect(renderBlock(createBlock("error"))).not.toContain("ak-err-acts");
    expect(renderBlock(createBlock("kpis"))).not.toContain("data-go");
  });
});

describe("phone navigation with its own routes", () => {
  const health = () => getKit("health")!;
  const active = (kit: Kit, id: string) => navItems(kit, kit.screens.findIndex((s) => s.id === id)).find((n) => n.active)?.label;

  it("opens the screen of each entry and highlights by screen", () => {
    expect(navItems(health(), 0).map((n) => n.target)).toEqual(["today", "workouts", "progress", "states"]);
    expect(active(health(), "log_form")).toBe("Nhật ký");
    expect(active(health(), "empty")).toBe("Hôm nay");
    expect(active(getKit("game")!, "empty")).toBe("Chơi");
  });

  it("falls back to a screen that still exists, and highlights nothing on added screens", () => {
    const at = health().screens.findIndex((s) => s.id === "workouts");
    expect(navItems(removeScreen(health(), at).kit, 0)[1].target).toBe("log_form");
    const added = addScreen(health());
    expect(navItems(added.kit, added.screenIndex).some((n) => n.active)).toBe(false);
  });
});
