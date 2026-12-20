import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Newsreader, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { Header } from "@/components/layout/Header";
import { OverlayProvider } from "@/components/overlay/OverlayProvider";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext", "vietnamese"],
  variable: "--font-jakarta",
  display: "swap",
});

const instrument = Newsreader({
  subsets: ["latin", "latin-ext", "vietnamese"],
  weight: ["400", "500"],
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin", "latin-ext", "vietnamese"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Prompting — Promting promting",
  description:
    "Biến suy nghĩ tiếng Việt thô thành prompt 4 lớp sắc nét cho Coding Agent. Học thuật ngữ UI qua specimen tương tác.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFFFFF" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem('prompting-theme');if(t==='dark'){document.documentElement.classList.add('dark');}var p=localStorage.getItem('prompting-palette');document.documentElement.dataset.palette=p||'silver';}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${jakarta.variable} ${instrument.variable} ${jetbrains.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh bg-canvas text-ink">
        <ThemeProvider>
          <OverlayProvider>
            <Header />
            <main className="mx-auto w-full max-w-[1120px] px-5 sm:px-8">{children}</main>
          </OverlayProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
