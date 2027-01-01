// Hàm độc lập cho page.evaluate. Chỉ trả tên phần tử, tọa độ và số đo CSS px.
export function inspectCenters() {
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return [];
  // Từ danh hiệu 16 px tới nút ngắn. Bỏ các thẻ lớn, dễ có bố cục riêng.
  const MIN_SIDE = 16, MAX_WIDTH = 240, MAX_HEIGHT = 96, MAX_LABEL = 24;
  const WIDTH_TOLERANCE = 2; // Chênh hơn 2 px có thể do xuống dòng, font thay thế hoặc co giãn khác trục.
  const range = document.createRange();
  const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const transparent = color => /^rgba\(.*,[ ]*0\)$|\/\s*0\)$/.test(color);
  const label = el => el.localName + (el.id ? "#" + CSS.escape(el.id)
    : [...el.classList].slice(0, 2).map(c => "." + CSS.escape(c)).join(""));

  function centered(el, css) {
    const radius = parseFloat(css.borderTopLeftRadius);
    const round = el.offsetWidth === el.offsetHeight &&
      radius >= (css.borderTopLeftRadius.endsWith("%") ? 50 : el.offsetHeight / 2);
    const border = ["Top", "Right", "Bottom", "Left"].every(side =>
      parseFloat(css[`border${side}Width`]) && !transparent(css[`border${side}Color`]));
    if (!round && !border && transparent(css.backgroundColor) && css.backgroundImage === "none") return false;
    if (css.display.includes("flex")) {
      return css.alignItems === "center" && css.justifyContent === "center";
    }
    if (css.display.includes("grid")) {
      return (css.justifyItems === "center" || css.justifyContent === "center") &&
        (css.alignItems === "center" || css.alignContent === "center");
    }
    return !["left", "right", "end"].includes(css.textAlign) &&
      (round || css.textAlign === "center" || parseFloat(css.lineHeight) === el.clientHeight);
  }

  // Một nhánh duy nhất, kể cả khi nhãn nằm trong span. Loại cả biểu tượng tạo bằng CSS.
  function single(el) {
    while (el instanceof HTMLElement) {
      if (["::before", "::after"].some(p => getComputedStyle(el, p).content !== "none")) return;
      const nodes = [...el.childNodes].filter(n => n instanceof Text ? n.data.trim() : n instanceof Element);
      if (nodes.length !== 1) return;
      el = nodes[0];
    }
    return el;
  }

  function textCenter(node) {
    const el = node.parentElement, css = getComputedStyle(el);
    const raw = node.data.trim();
    if (raw.length > MAX_LABEL || !/^[\p{Script=Latin}\d\p{M} .,+%\-]+$/u.test(raw) ||
        !visible(el) || transparent(css.color) || transparent(css.webkitTextFillColor) || css.writingMode !== "horizontal-tb") return;
    const start = node.data.indexOf(raw);
    range.setStart(node, start);
    range.setEnd(node, start + raw.length);
    const lines = range.getClientRects();
    if (lines.length !== 1 || !lines[0].width) return;
    const r = lines[0];
    const text = css.textTransform === "uppercase" ? raw.toUpperCase()
      : css.textTransform === "lowercase" ? raw.toLowerCase() : raw;
    ctx.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    ctx.letterSpacing = css.letterSpacing === "normal" ? "0px" : css.letterSpacing;
    const m = ctx.measureText(text);
    // Range cho vị trí đường cơ sở. Dấu và chân chữ không kéo tâm dọc khỏi thân chữ.
    const k = r.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
    if (!(k > 0) || Math.abs(m.width * k - r.width) > WIDTH_TOLERANCE) return;
    const h = /^\d+$/.test(text) ? m : ctx.measureText("H");
    return {
      x: r.left + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) * k / 2,
      y: r.top + (m.fontBoundingBoxAscent + (h.actualBoundingBoxDescent - h.actualBoundingBoxAscent) / 2) * k,
    };
  }

  function iconCenter(svg) {
    // Đo các nét trong viewBox, kể cả khi SVG có khoảng trắng lệch một bên.
    if (!visible(svg) || svg.querySelector("polygon, image, text, use, foreignObject") ||
        /play|triangle/i.test(label(svg))) return;
    const clip = getComputedStyle(svg).overflow === "hidden" && svg.getBoundingClientRect();
    let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
    for (const part of svg.querySelectorAll("path,rect,circle,ellipse,line,polyline")) {
      if (!visible(part) || part.closest("defs,clipPath,mask")) continue;
      const css = getComputedStyle(part);
      if ((css.fill === "none" || transparent(css.fill)) && (css.stroke === "none" || transparent(css.stroke))) continue;
      // Tam giác phát thường là một path kín ba cạnh, đôi khi chỉ có nét viền.
      if (part.localName === "path") {
        const d = part.getAttribute("d") || "";
        if (css.fill !== "none" || (/z\s*$/i.test(d) && (d.match(/[a-z]/gi) ?? []).length <= 4)) return;
      }
      const r = part.getBoundingClientRect();
      // Mảng sáng trang trí ở góc có thể tràn khỏi SVG. Hộp DOM vẫn chứa cả phần bị cắt.
      if (clip && css.stroke === "none" && Number(css.opacity) < 1 &&
          (r.left < clip.left || r.right > clip.right || r.top < clip.top || r.bottom > clip.bottom)) continue;
      left = Math.min(left, r.left);
      right = Math.max(right, r.right);
      top = Math.min(top, r.top);
      bottom = Math.max(bottom, r.bottom);
    }
    if (right > left || bottom > top) return { x: (left + right) / 2, y: (top + bottom) / 2 };
  }

  const rows = [];
  for (const el of document.body.querySelectorAll("*")) {
    if (!(el instanceof HTMLElement) || el.childElementCount > 1 || el.closest("pre,code,textarea,[contenteditable=true]")) continue;
    const { x, y, width, height } = el.getBoundingClientRect();
    if (width < MIN_SIDE || height < MIN_SIDE || width > MAX_WIDTH || height > MAX_HEIGHT ||
        x < 0 || y < 0 || x + width > innerWidth || y + height > innerHeight) continue;
    const css = getComputedStyle(el);
    if (!centered(el, css) || !visible(el)) continue;
    const node = single(el);
    const icon = node instanceof SVGSVGElement;
    if (!icon && !(node instanceof Text)) continue;
    const point = icon ? iconCenter(node) : textCenter(node);
    if (!point || point.x < x || point.x > x + width || point.y < y || point.y > y + height) continue;
    const cx = x + width / 2, cy = y + height / 2;
    if (!el.contains(document.elementFromPoint(cx, cy)) ||
        !el.contains(document.elementFromPoint(point.x, point.y))) continue;
    const detail = (el.parentElement.id && !el.id ? label(el.parentElement) + " > " : "") + label(el);
    // Chỉ hạ sàn cho vòng tròn có bốn góc bo đều và một hoặc hai chữ số.
    const radius = css.borderRadius;
    const smallRoundNumber = !icon && width === height && width >= 20 && width <= 32 &&
      /^\d{1,2}$/.test(node.data.trim()) && !radius.includes(" ") &&
      parseFloat(radius) >= (radius.endsWith("%") ? 50 : el.offsetHeight / 2);
    rows.push({ detail, kind: icon ? "icon" : "text", x, y, width, height,
      dx: point.x - cx, dy: point.y - cy, smallRoundNumber, viewport: `${innerWidth}×${innerHeight}` });
  }
  return rows;
}

// 486 nhãn Inter/Noto Sans căn đúng lệch tối đa 2,5 px ngang, 2,96% dọc.
// Số trong vòng 47 px lệch 6 px (12,8%). Đo lại khi đổi cách tính đường cơ sở.
// 99.640 mẫu số trong vòng 20–32 px với dòng vừa khung lệch tối đa 1,91 px.
const MIN_PX = 3, SMALL_NUMBER_PX = 2, MIN_RATIO = 0.075;

export function centerFindings(samples = []) {
  const rows = [];
  for (const { kind, detail, x, y, width, height, dx, dy, smallRoundNumber, viewport } of samples) {
    const shifts = [];
    const floor = smallRoundNumber ? SMALL_NUMBER_PX : MIN_PX;
    function check(delta, size, direction) {
      const px = Math.abs(delta);
      if (px >= floor && px >= size * MIN_RATIO)
        shifts.push(`${direction} ${+px.toFixed(1)} px (${+(100 * px / size).toFixed(1)}%)`);
    }
    check(dx, width, dx < 0 ? "sang trái" : "sang phải");
    check(dy, height, dy < 0 ? "lên" : "xuống");
    if (!shifts.length) continue;
    const icon = kind === "icon";
    rows.push({
      antipattern: "center-" + kind, severity: "warning",
      name: icon ? "Biểu tượng lệch tâm" : "Chữ lệch tâm",
      description: icon ? "Kiểm tra padding hai bên và khoảng trống trong viewBox của SVG."
        : "Cân lại padding và đặt line-height của nhãn vừa với chiều cao khung.",
      snippet: `${detail} @${Math.round(x)},${Math.round(y)} - ${viewport} - lệch ${shifts.join(", ")}`,
    });
  }
  return rows;
}
