// Theo app-check/audit.ts và metrics.ts. Đo bằng CSS px như Studio, không lấy kích thước PNG @2x.
const DEFAULT_VIEWPORT = { width: 402, height: 874 };
const TARGET = 44, FONT = 16;

export function phoneViewport(shot, ref) {
  for (const screen of [shot, ref]) {
    if (screen?.device !== "iphone") continue;
    const { width, height } = screen.density ?? {};
    if ([width, height].every(n => Number.isInteger(n) && n > 0)) return { width, height };
  }
  return DEFAULT_VIEWPORT;
}

export function phoneFindings({ controls, widths, overlaps, errors }, scope) {
  const rows = [];
  function add(rule, name, description, snippet) {
    rows.push({ antipattern: "phone-" + rule, severity: "error", name: "Điện thoại - " + name, description, snippet });
  }
  const fits = r => r.width >= TARGET && r.height >= TARGET;
  for (const control of controls) {
    if (scope !== "type" && !fits(control) && !control.labels.some(fits))
      add("touch", "Vùng bấm nhỏ", `Vùng bấm hoặc nhãn đi kèm cần rộng và cao ít nhất ${TARGET} px.`, control.detail);
    if (scope !== "layout" && control.font < FONT)
      add("font", "Chữ trong ô nhập nhỏ", `Cỡ chữ trong ô nhập cần từ ${FONT} px để tránh phóng to khi nhập.`,
        `${control.detail} - chữ ${control.font} px`);
  }
  if (scope !== "type") {
    for (const { detail, width, limit } of widths) {
      if (width > limit) add("width", "Tràn ngang", "Nội dung rộng hơn khung hiển thị.", `${detail} - ${width} > ${limit} px`);
    }
    for (const detail of overlaps) add("overlap", "Chữ chồng lên nhau", "Hai phần chữ cùng hiện ở một vị trí.", detail);
  }
  if (!scope) {
    for (const detail of errors) add("console", "Lỗi console", "Trang báo lỗi khi mở trên điện thoại.", detail);
  }
  return rows;
}

// Cài trước goto để bắt cả lỗi trong script đầu trang. Không đưa query và fragment vào vị trí nguồn.
export function watchErrors(page, viewport) {
  const errors = [];
  function record(message, location) {
    const url = URL.canParse(location?.url) ? new URL(location.url) : null;
    const path = url && ["http:", "https:"].includes(url.protocol) ? url.pathname : "page";
    const at = location?.lineNumber == null ? "" : `:${location.lineNumber + 1}:${location.columnNumber + 1}`;
    errors.push(`page ${viewport.width}×${viewport.height} px @${path}${at} - ${message.replace(/\s+/g, " ").slice(0, 180)}`);
  }
  page.on("console", msg => {
    if (msg.type() === "error") record(msg.text(), msg.location());
  });
  page.on("pageerror", error => {
    const frame = error.stack?.match(/\bat (?:.*?\()?((?:https?):\/\/\S+):(\d+):(\d+)\)?/);
    record(error.message, frame && { url: frame[1], lineNumber: Number(frame[2]) - 1, columnNumber: Number(frame[3]) - 1 });
  });
  return errors;
}

// Playwright chuyển nguyên hàm vào trang. Chỉ lấy tên phần tử và số đo, không lấy chữ hay giá trị ô nhập.
export function inspectPhone(viewport) {
  const rect = el => el.getBoundingClientRect();
  const name = el => el.localName + (el.id ? "#" + CSS.escape(el.id)
    : [...el.classList].slice(0, 2).map(c => "." + CSS.escape(c)).join(""));
  const size = r => `${+r.width.toFixed(2)}×${+r.height.toFixed(2)} px`;
  const describe = (el, r = rect(el)) => `${name(el)} @${Math.round(r.x)},${Math.round(r.y)} ${size(r)}`;
  const drawn = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    && rect(el).width > 0 && rect(el).height > 0;
  const visible = el => {
    const r = rect(el);
    return r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && drawn(el);
  };

  const root = document.documentElement;
  const width = Math.max(root.scrollWidth, root.clientWidth, document.body.scrollWidth);
  let edge = root;
  if (width > viewport.width) {
    // Khi thấy phần tử chạm mép tràn, chỉ luôn nó thay vì chỉ nêu kích thước trang.
    for (const el of document.body.querySelectorAll("*")) {
      if (Math.round(rect(el).right + scrollX) === width && drawn(el)) {
        edge = el;
        break;
      }
    }
  }
  const widths = [{ detail: describe(edge), limit: viewport.width, width }];
  for (const el of document.querySelectorAll("main,article,dialog,[role=main],[role=dialog]")) {
    if (visible(el) && el.clientWidth) widths.push({ detail: describe(el), width: el.scrollWidth, limit: el.clientWidth });
  }

  const controls = [];
  const content = "[contenteditable]:not([contenteditable=false])";
  const targets = "button,a[href],select,textarea,input:not([type=hidden]),summary,[role=button],[role=link],[role=tab],[role=checkbox],[role=switch],[role=radio]," + content;
  const editable = "select,textarea,input:not(:is([type=button],[type=submit],[type=reset],[type=image],[type=color],[type=range],[type=file],[type=radio],[type=checkbox]))," + content;
  for (const el of document.querySelectorAll(targets)) {
    if (!visible(el) || el.closest("[inert],[aria-disabled=true]") || el.matches(":disabled")) continue;
    const r = rect(el);
    const x = (Math.max(0, r.left) + Math.min(innerWidth, r.right)) / 2;
    const y = (Math.max(0, r.top) + Math.min(innerHeight, r.bottom)) / 2;
    if (!el.contains(document.elementFromPoint(x, y))) continue;
    const labels = [...(el.labels ?? [])].filter(visible).map(label => {
      const { width, height } = rect(label);
      return { width, height };
    });
    const font = el.matches(editable) && !el.hasAttribute("readonly") ? parseFloat(getComputedStyle(el).fontSize) : undefined;
    controls.push({ detail: describe(el, r), width: r.width, height: r.height, labels, font });
  }

  // Cắt từng dòng theo khung cuộn trước khi tìm giao nhau.
  const lines = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement;
    if (!node.nodeValue.trim() || !drawn(el) ||
        el.closest("script,style,noscript,textarea,pre,code,math,svg,.katex,[contenteditable=true]")) continue;
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      let left = Math.max(0, r.left), top = Math.max(0, r.top);
      let right = Math.min(innerWidth, r.right), bottom = Math.min(innerHeight, r.bottom);
      if (right <= left || bottom <= top) continue;
      for (let p = el; p && p !== document.body; p = p.parentElement) {
        const css = getComputedStyle(p);
        if (css.display === "inline") continue;
        const clip = rect(p);
        if (css.overflowX !== "visible") {
          left = Math.max(left, clip.left);
          right = Math.min(right, clip.right);
        }
        if (css.overflowY !== "visible") {
          top = Math.max(top, clip.top);
          bottom = Math.min(bottom, clip.bottom);
        }
      }
      if (right - left > 2 && bottom - top > 2) lines.push({ el, left, top, right, bottom });
    }
  }

  // Bỏ qua lớp phủ có nền riêng như menu và thanh tiêu đề ghim.
  function coveredBy(upper, lower) {
    for (let p = upper; p && !p.contains(lower); p = p.parentElement) {
      const css = getComputedStyle(p);
      const alpha = css.backgroundColor.match(/(?:,|\/)\s*([\d.]+)\)$/);
      const solid = !css.backgroundColor.startsWith("rgba") && !css.backgroundColor.includes("/") || Number(alpha?.[1]) >= 0.9;
      if (solid || css.backgroundImage !== "none" || css.backdropFilter !== "none") return true;
    }
    return false;
  }
  const overlaps = new Set();
  lines.sort((a, b) => a.top - b.top);
  for (const [i, a] of lines.entries()) {
    for (let j = i + 1; j < lines.length && lines[j].top < a.bottom; j++) {
      const b = lines[j];
      if (a.el === b.el) continue;
      const left = Math.max(a.left, b.left), top = b.top;
      const width = Math.min(a.right, b.right) - left, height = Math.min(a.bottom, b.bottom) - top;
      if (width <= 2 || height <= Math.min(a.bottom - a.top, b.bottom - b.top) / 2) continue;
      const stack = document.elementsFromPoint(left + width / 2, top + height / 2);
      const ai = stack.indexOf(a.el), bi = stack.indexOf(b.el);
      const unknown = ai < 0 || bi < 0;
      if ((unknown || ai < bi) && coveredBy(a.el, b.el)) continue;
      if ((unknown || bi < ai) && coveredBy(b.el, a.el)) continue;
      overlaps.add(`${describe(a.el)} và ${describe(b.el)} - giao @${Math.round(left)},${Math.round(top)} ${size({ width, height })}`);
    }
  }
  return { controls, widths, overlaps: [...overlaps] };
}
