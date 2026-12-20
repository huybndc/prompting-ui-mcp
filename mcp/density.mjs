// Hàm được Playwright gửi nguyên vẹn vào trang. Không đọc nội dung ô nhập,
// không cuộn, không sửa DOM. Tất cả kích thước dưới đây là CSS pixel.
function inspectViewport() {
  const width = innerWidth, height = innerHeight;
  const minArea = width * height * 0.02; // Đợt 2 - phần thật sự nằm trong viewport
  const area = r => Math.max(0, r.right - r.left) * Math.max(0, r.bottom - r.top);
  const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
    && area(el.getBoundingClientRect()) > 0;
  const largest = elements => elements.filter(visible).sort((a, b) =>
    area(b.getBoundingClientRect()) - area(a.getBoundingClientRect()))[0];
  const inputSelector = 'textarea,input:not([type]),input:is([type=text],[type=email],[type=search],[type=password],[type=url],[type=tel],[type=number]),[role=textbox],[contenteditable=true]';
  const controls = 'button,input,textarea,a[href],select,summary,[contenteditable=true],[role=button],[role=tab],[role=link],[role=menuitem],[role=checkbox],[role=switch],[role=textbox],[role=combobox]';
  const marked = [...document.querySelectorAll("[data-primary]")].find(visible);
  const main = [...document.querySelectorAll('main,[role=main]')].find(visible);
  const largestInput = root => largest([...root.querySelectorAll(inputSelector)]);
  const input = marked?.matches(inputSelector) ? marked : (marked && largestInput(marked))
    || largestInput(main || document) || largestInput(document);
  const primary = marked || (main && !main.contains(input) ? main : input) || main;
  const scope = input?.closest("form") || main || document;
  const actionSelector = 'button,[role=button],input[type=submit]';
  const actions = [...scope.querySelectorAll(actionSelector)].filter(visible);
  const action = marked?.matches(actionSelector) ? marked
    : actions.find(el => el.hasAttribute("data-primary"))
      || actions.find(el => el.matches('[type=submit],.primary,[data-variant=primary]') ||
        /^(gửi|send|submit)(\s|$)/i.test((el.getAttribute("aria-label") || el.textContent).trim()))
      || actions.find(el => el.form && el.type === "submit") || (input && actions.length === 1 ? actions[0] : null);
  const cutoff = primary?.getBoundingClientRect().top;
  const issues = [];
  for (const [name, el] of [["input", input], ["button", action]]) {
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.top < 0 || r.left < 0 || r.bottom > height || r.right > width) {
      issues.push(name + "-outside");
      continue;
    }
    // Mẫu giữa và gần bốn cạnh, tránh nhầm phần góc bo là bị che.
    if ([[.5,.5],[.1,.5],[.9,.5],[.5,.1],[.5,.9]].some(([x,y]) =>
      !el.contains(document.elementFromPoint(r.left + x*r.width, r.top + y*r.height)))) {
      issues.push(name + "-covered");
    }
  }

  // Cắt theo vùng cuộn của tổ tiên. Dùng chung kết quả cho các phần tử cùng cấp.
  const viewport = { left: 0, top: 0, right: width, bottom: height };
  const clips = new Map([[document.documentElement, viewport]]);
  function bounds(el) {
    if (!el || getComputedStyle(el).position === "fixed") return viewport;
    const parent = el.parentElement;
    if (!clips.has(parent)) {
      const clip = { ...bounds(parent) };
      const css = getComputedStyle(parent);
      const r = parent.getBoundingClientRect();
      if (css.overflowX !== "visible") {
        clip.left = Math.max(clip.left, r.left);
        clip.right = Math.min(clip.right, r.right);
      }
      if (css.overflowY !== "visible") {
        clip.top = Math.max(clip.top, r.top);
        clip.bottom = Math.min(clip.bottom, r.bottom);
      }
      clips.set(parent, clip);
    }
    return clips.get(parent);
  }

  const before = [], sizes = new Set(), accents = new Set();
  let blocks = 0, peers = 0;
  const painted = color => color !== "transparent" && !/^(?:rgba\(.*,|.*\/)\s*0\)$/.test(color);
  function accent(color) {
    if (!painted(color)) return;
    const rgb = color.match(/^rgba?\((\d+), (\d+), (\d+)/)?.slice(1).map(Number);
    // Lọc xám và sắc nền gần xám. Xem lại nếu bảng màu app chuyển sang pastel.
    if (rgb && Math.max(...rgb) - Math.min(...rgb) >= 32) accents.add(rgb.join(","));
    if (/^oklch\(/.test(color) && parseFloat(color.split(" ")[1]) >= .05) accents.add(color);
  }
  for (const el of document.body.querySelectorAll("*")) {
    const r = el.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= height || r.right <= 0 || r.left >= width || !visible(el)) continue;
    const clip = bounds(el);
    const box = { left: Math.max(clip.left, r.left), right: Math.min(clip.right, r.right),
      top: Math.max(clip.top, r.top), bottom: Math.min(clip.bottom, r.bottom) };
    if (!area(box)) continue;
    const css = getComputedStyle(el);
    const control = el.matches(controls);
    if (control && !el.parentElement.closest(controls) &&
        el.contains(document.elementFromPoint((box.left+box.right)/2, (box.top+box.bottom)/2))) peers++;
    if (control || [...el.childNodes].some(node => node.nodeType === 3 && node.textContent.trim())) {
      sizes.add(css.fontSize);
      accent(css.color);
    }
    accent(css.backgroundColor);
    const sides = ["Top","Right","Bottom","Left"].filter(side => parseFloat(css["border"+side+"Width"]) &&
      painted(css["border"+side+"Color"]));
    for (const side of sides) accent(css["border"+side+"Color"]);
    if (area(box) < minArea || !(sides.length || painted(css.backgroundColor) ||
      css.backgroundImage !== "none" || css.boxShadow !== "none")) continue;
    blocks++;
    if (primary && !el.contains(primary) && box.top < cutoff) {
      before.push({ ...box, bottom: Math.min(box.bottom, cutoff) });
    }
  }

  // Hợp các hình chữ nhật theo lát dọc để thẻ lồng/chồng chỉ chiếm diện tích một lần.
  const edges = [...new Set(before.flatMap(r => [r.left, r.right]))].sort((a,b) => a-b);
  let used = 0;
  for (let i = 1; i < edges.length; i++) {
    let end = 0;
    const strip = before.filter(r => r.left < edges[i] && r.right > edges[i-1]).sort((a,b) => a.top-b.top);
    for (const r of strip) {
      used += (edges[i]-edges[i-1]) * Math.max(0, r.bottom - Math.max(end, r.top));
      end = Math.max(end, r.bottom);
    }
  }
  return { width, height, blocks, beforePct: primary ? Math.round(1000 * used / (width * height)) / 10 : null,
    controls: peers, fontSizes: sizes.size, accents: accents.size, issues };
}

export async function measureDensity(page) {
  return page.evaluate(inspectViewport).catch(() => null);
}

const labels = {
  "input-outside": "ô nhập ngoài màn", "button-outside": "nút chính ngoài màn",
  "input-covered": "ô nhập bị che", "button-covered": "nút chính bị che",
};

export function densityReport(current, baseline) {
  const warnings = [];
  const missing = "Chưa có mốc so app thật";
  if (!current) return { measured: false, text: "Chưa đo bố cục - " + missing, warnings };
  const base = baseline?.width === current.width && baseline.height === current.height ? baseline : null;
  const value = (key, unit = "") => {
    const format = v => v == null ? "chưa xác định" : v + unit;
    return format(current[key]) + (base ? " (app thật " + format(base[key]) + ")" : "");
  };
  const lines = [
    `Mật độ ${current.width}×${current.height} - ${value("blocks")} khối nổi - phần phụ trước vùng chính ${value("beforePct", "%")} - ${value("controls")} điều khiển - ${value("fontSizes")} cỡ chữ - ${value("accents")} màu nhấn`,
  ];
  if (!base) lines.push(missing);
  if (current.beforePct == null) lines.push("Chưa đo bố cục - không xác định được vùng chính");
  if (current.issues.length) {
    const issue = current.issues.map(id => labels[id]).join(", ");
    if (base?.beforePct != null && current.beforePct > base.beforePct) {
      warnings.push("Cảnh báo mềm - " + issue + " - phần phụ tăng, cân nhắc gom thành một hàng hoặc menu");
    } else lines.push("Thao tác - " + issue);
  }
  return { measured: true, text: [...lines, ...warnings].join("\n"), warnings };
}
