import type { Metadata } from "next";
import { Studio } from "@/components/studio/Studio";

export const metadata: Metadata = { title: "Xưởng UI — Prompting" };

export default function StudioPage() {
  return <Studio />;
}
