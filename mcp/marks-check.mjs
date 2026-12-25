// Kiểm dấu tiếng Việt trên trang đã dựng: dấu chạm dòng khác hoặc bị khung cắt mất.
// Đo theo nét mực thật của từng chữ (canvas measureText), không suy từ line-height, nên bắt được cả chữ
// thường và tiêu đề tách thành nhiều <span>.

/** Chạy trong trang (Playwright page.evaluate). Chỉ trả tên phần tử và số đo, không trả chữ trên trang. */
export function inspectMarks() {
  const ctx = document.createElement("canvas").getContext("2d");
  const segmenter = new Intl.Segmenter("vi", { granularity: "grapheme" });
  const ABOVE = /[\u0300-\u0303\u0306\u0309]/, BELOW = /\u0323/;
  const VI = /[\u0300-\u0303\u0306\u0309\u0323\u031b]/;
  const rect = el => el.getBoundingClientRect();
  const name = el => el.localName + (el.id ? "#" + CSS.escape(el.id) : [...el.classList].slice(0, 2).map(c => "." + CSS.escape(c)).join(""));
  const at = (el, x, y) => `${name(el)} @${Math.round(x)},${Math.round(y)}`;
  const turned = el => {
    for (let p = el; p; p = p.parentElement) {
      const t = getComputedStyle(p).transform;
      if (t !== "none") {
        const m = new DOMMatrix(t);
        if (Math.abs(m.b) > 1e-3 || Math.abs(m.c) > 1e-3) return true;
      }
    }
    return false;
  };

  // Mỗi mảnh là phần chữ của một nút văn bản nằm trên một dòng.
  const frags = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.data.trim() || el.closest("script,style,noscript,textarea,svg,math,.katex,pre,code")) continue;
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) if (r.width > 2 && r.height > 2) frags.push({ node, el, r, vi: VI.test(node.data.normalize("NFD")) });
  }

  const cache = new Map();
  function glyphs(node, el) {
    if (cache.has(node)) return cache.get(node);
    const css = getComputedStyle(el), out = [];
    cache.set(node, out);
    if (css.writingMode !== "horizontal-tb" || turned(el)) return out;
    ctx.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    for (const { segment, index } of segmenter.segment(node.data)) {
      if (!segment.trim()) continue;
      const text = css.textTransform === "uppercase" ? segment.toUpperCase() : segment;
      range.setStart(node, index);
      range.setEnd(node, index + segment.length);
      const r = range.getBoundingClientRect();
      if (!r.width) continue;
      const m = ctx.measureText(text), full = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
      const k = r.height / full, base = r.top + m.fontBoundingBoxAscent * k, nfd = text.normalize("NFD");
      out.push({
        left: r.left - m.actualBoundingBoxLeft * k, right: r.left + m.actualBoundingBoxRight * k,
        top: base - m.actualBoundingBoxAscent * k, bottom: base + m.actualBoundingBoxDescent * k,
        base, line: r.top, above: ABOVE.test(nfd), below: BELOW.test(nfd),
      });
    }
    return out;
  }
  const ofLine = f => glyphs(f.node, f.el).filter(g => Math.abs(g.line - f.r.top) < 2);
  // Phần khung còn nhìn thấy: chữ sau dấu "…" hoặc trong phần thu gọn vẫn có toạ độ nhưng không hiện ra.
  const boxes = new Map();
  function visibleBox(el) {
    if (!el || el === document.documentElement) return { left: -Infinity, top: -Infinity, right: Infinity, bottom: Infinity };
    if (boxes.has(el)) return boxes.get(el);
    const box = { ...visibleBox(el.parentElement) }, css = getComputedStyle(el);
    if (css.display !== "inline") {
      const r = rect(el);
      if (css.overflowX !== "visible") { box.left = Math.max(box.left, r.left); box.right = Math.min(box.right, r.right); }
      if (css.overflowY !== "visible") { box.top = Math.max(box.top, r.top); box.bottom = Math.min(box.bottom, r.bottom); }
    }
    boxes.set(el, box);
    return box;
  }
  const shown = f => {
    const box = visibleBox(f.el);
    return ofLine(f).filter(g => {
      const x = (g.left + g.right) / 2, y = (g.top + g.bottom) / 2;
      return x > box.left && x < box.right && y > box.top && y < box.bottom;
    });
  };
  // Hai mảnh cùng một khối chữ: cùng phần tử, cùng cha, hoặc cái này nằm trong cái kia.
  const related = (a, b) => a === b || a.parentElement === b.parentElement || a.contains(b) || b.contains(a);

  const touches = new Map(), clips = new Map();
  const keep = (map, el, px, x, y) => { if (!(map.get(el)?.px >= px)) map.set(el, { px, x, y }); };
  frags.sort((a, b) => a.r.top - b.r.top);
  for (const [i, a] of frags.entries()) {
    for (let j = i + 1; j < frags.length && frags[j].r.top < a.r.bottom; j++) {
      const b = frags[j];
      if (!a.vi && !b.vi || b.r.top - a.r.top < a.r.height * 0.3) continue;
      if (Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) <= 0 || !related(a.el, b.el)) continue;
      const lower = shown(b);
      for (const up of shown(a)) for (const low of lower) {
        if (!low.above && !up.below) continue;
        if (Math.min(up.right, low.right) - Math.max(up.left, low.left) <= 0) continue;
        const px = up.bottom - low.top;
        if (px > 1) keep(touches, b.el, px, low.left, low.top);
      }
    }
    if (!a.vi) continue;
    // Khung overflow hidden cắt mất dấu. Bỏ qua dòng bị cuộn hoặc thu gọn: chân chữ phải còn trong khung.
    for (let p = a.el; p && p !== document.body; p = p.parentElement) {
      const css = getComputedStyle(p);
      if (css.display === "inline" || !["hidden", "clip"].includes(css.overflowY)) continue;
      const box = rect(p), top = box.top + p.clientTop, bottom = top + p.clientHeight;
      if (a.r.top >= top - 0.5 && a.r.bottom <= bottom + 0.5) continue;
      for (const g of ofLine(a)) {
        const size = a.r.height, inside = g.base > top + size * 0.4 && g.base <= bottom + 0.5;
        const px = Math.max(g.above ? top - g.top : 0, g.below ? g.bottom - bottom : 0);
        if (inside && px > 1) keep(clips, a.el, px, g.left, g.top);
      }
    }
  }
  const rows = map => [...map].map(([el, { px, x, y }]) => ({ detail: at(el, x, y), px: +px.toFixed(1) }));
  return { touches: rows(touches), clips: rows(clips) };
}

export function marksFindings(marks, scope) {
  if (!marks || scope === "layout") return [];
  const row = (rule, name, description, list, verb) => list.map(({ detail, px }) => ({
    antipattern: "vi-marks-" + rule, severity: "warning", name, description, snippet: `${detail} - ${verb} ${px} px`,
  }));
  return [
    ...row("touch", "Dấu tiếng Việt chạm dòng khác", "Tăng line-height của khối chữ này cho tới khi dấu tách khỏi dòng kề.", marks.touches, "chạm"),
    ...row("clip", "Dấu tiếng Việt bị cắt", "Khung overflow hidden thấp hơn nét chữ. Tăng line-height hoặc thêm padding dọc.", marks.clips, "mất"),
  ];
}
