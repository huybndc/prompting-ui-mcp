import { Be_Vietnam_Pro, Inter, Newsreader, Space_Grotesk } from "next/font/google";

// Fonts only the App Kit previews use (Jakarta and JetBrains Mono come from the root layout).
// All carry the `vietnamese` subset; not preloaded, so other pages never fetch them.
const inter = Inter({ subsets: ["latin", "latin-ext", "vietnamese"], variable: "--font-ak-inter", display: "swap", preload: false });
const space = Space_Grotesk({ subsets: ["latin", "latin-ext", "vietnamese"], variable: "--font-ak-space", display: "swap", preload: false });
const beVietnam = Be_Vietnam_Pro({ subsets: ["latin", "latin-ext", "vietnamese"], weight: ["400", "500", "600", "700"], variable: "--font-ak-bevietnam", display: "swap", preload: false });
const newsreader = Newsreader({ subsets: ["latin", "latin-ext", "vietnamese"], weight: ["400", "500", "600", "700"], variable: "--font-ak-newsreader", display: "swap", preload: false });

export const APPKIT_FONT_VARS = [inter, space, beVietnam, newsreader].map((f) => f.variable).join(" ");
