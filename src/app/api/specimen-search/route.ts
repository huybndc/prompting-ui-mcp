import { SPECIMENS, SPECIMEN_MAP } from "@/data/specimens";
import { groqJSON } from "@/lib/groq";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const query = typeof body?.query === "string" ? body.query.trim().slice(0, 500) : "";
  if (!query) return Response.json({error: "Thiếu mô tả"}, {status: 400});
  try {
    const {data} = await groqJSON<{ids: unknown}>([
      {role: "system", content: "Rank up to 12 matching UI effects by the user's description. Return JSON {ids: string[]} using only these IDs, or an empty array.\n" + SPECIMENS.map(s => s.id + " — " + s.nameVi).join("\n")},
      {role: "user", content: query},
    ]);
    if (!Array.isArray(data.ids)) throw new Error("Invalid response");
    return Response.json({ids: [...new Set(data.ids.filter(id => typeof id === "string" && Object.hasOwn(SPECIMEN_MAP, id)))].slice(0,12)});
  } catch { return Response.json({error: "Tìm kiếm AI tạm thời gián đoạn"}, {status: 503}); }
}
