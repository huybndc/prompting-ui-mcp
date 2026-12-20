export const metadata = { title: "Credits — Prompting" };

const CREDITS = [
  { name: "Magic UI, HyperUI", license: "MIT" },
  { name: "Paper Shaders, Playwright Core, sharp", license: "Apache-2.0" },
  { name: "libvips", license: "LGPL-3.0-or-later" },
  { name: "caniuse-lite", license: "CC-BY-4.0" },
  { name: "MCP SDK, Zod, server-only", license: "MIT" },
  { name: "Be Vietnam Pro, Inter, Space Grotesk (Google Fonts)", license: "SIL OFL 1.1" },
  { name: "Next.js", license: "MIT" },
  { name: "React", license: "MIT" },
  { name: "Tailwind CSS", license: "MIT" },
  { name: "Framer Motion", license: "MIT" },
  { name: "lucide-react and Feather", license: "ISC / MIT" },
  { name: "TypeScript", license: "Apache-2.0" },
  { name: "Vitest", license: "MIT" },
  { name: "Plus Jakarta Sans, Newsreader, JetBrains Mono (Google Fonts)", license: "SIL OFL 1.1" },
  { name: "Free Dictionary API (US pronunciation audio)", license: "service terms" },
  { name: "Groq API (LLM and Whisper)", license: "service terms" },
];

export default function AboutPage() {
  return (
    <section className="mx-auto max-w-[640px] py-12">
      <h1 className="font-serif text-3xl">Credits</h1>
      <p className="mt-3 text-sm text-muted">Prompting is built on these upstream projects and services.</p>
      <ul className="mt-8 divide-y divide-hairline border-y border-hairline">
        {CREDITS.map((c) => (
          <li key={c.name} className="flex items-baseline justify-between gap-4 py-3 text-sm">
            <span>{c.name}</span>
            <span className="font-mono text-xs text-muted">{c.license}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
