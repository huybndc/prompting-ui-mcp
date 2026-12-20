import type { MockupDevice } from "./mockups";

export type FrameDevice = Exclude<MockupDevice, "other">;

export interface FrameChoice {
  device: FrameDevice;
  size: string;
}

/** Screen sizes (CSS px) the review stage can give an HTML mockup. The first one is the default. */
export const FRAME_SIZES: Record<FrameDevice, { value: string; label: string }[]> = {
  phone: [
    { value: "402x874", label: "iPhone 16 Pro" },
    { value: "375x667", label: "iPhone SE" },
    { value: "440x956", label: "iPhone 16 Pro Max" },
  ],
  ipad: [
    { value: "810x1080", label: "iPad dọc" },
    { value: "1080x810", label: "iPad ngang" },
  ],
  laptop: [
    { value: "1280x800", label: "Laptop 1280×800" },
    { value: "1280x720", label: "Laptop 1280×720" },
    { value: "1920x950", label: "Màn của bạn 1920×950" },
  ],
};

const FRAME_PADDING: Record<FrameDevice, number> = { laptop: 6, ipad: 9, phone: 6 };

export function defaultFrameChoice(device: MockupDevice): FrameChoice {
  const d: FrameDevice = device === "other" ? "laptop" : device;
  return { device: d, size: FRAME_SIZES[d][0].value };
}

/**
 * The page inside the frame always gets the real device size. Fitting the stage only changes
 * the CSS scale, so the mockup never reflows to the size of the review panel.
 */
export function fitScreen(box: { w: number; h: number }, size: string, device: FrameDevice, fullSize: boolean) {
  const [width, height] = size.split("x").map(Number);
  const pad = FRAME_PADDING[device];
  const outerWidth = width + 2 * pad;
  const outerHeight = height + 2 * pad;
  const scale = fullSize ? 1 : Math.max(0.05, Math.min(box.w / outerWidth, box.h / outerHeight, 1));
  return { width, height, pad, outerWidth, outerHeight, scale };
}
