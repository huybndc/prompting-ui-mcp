import type { Metadata } from "next";
import { SpecimenGallery } from "@/components/specimens/SpecimenGallery";
import { specimenKits } from "@/data/specimen-tiers";
import { KITS } from "@/lib/appkit";
import { readSpecimenUsage } from "@/lib/specimen-usage";

export const metadata: Metadata = { title: "Specimens — Prompting" };
// "Agent dùng N lần" reads the live MCP log on each visit.
export const dynamic = "force-dynamic";

export default async function SpecimensPage() {
  return <SpecimenGallery usage={await readSpecimenUsage()} kitsOf={specimenKits(KITS)} />;
}
