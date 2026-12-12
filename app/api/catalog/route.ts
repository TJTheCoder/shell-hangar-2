import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
type CatalogDbRow = { id: string; kind: string; name: string | null; sp_cost: number; details?: Record<string, unknown> };

export async function GET(request: Request) {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const summary = new URL(request.url).searchParams.get("summary") === "1";
  const selection = summary ? "id,kind,name,sp_cost,details" : "id,kind,name,sp_cost,details";
  const { data, error } = await db.from("shell_nonweapon_catalog_public").select(selection).order("name");
  if (error) return NextResponse.json({ error: "Unable to load converted nonweapon catalogs." }, { status: 503 });
  const items = ((data ?? []) as unknown as CatalogDbRow[]).map((row) => ({ ...(row.details ?? {}), id: row.id, kind: row.kind, name: row.name, spCost: row.sp_cost }));
  return NextResponse.json({
    standardSystems: items.filter((item) => item.kind === "standard-system"),
    frameSpecs: items.filter((item) => item.kind === "frame-spec"),
    coreSystems: items.filter((item) => item.kind === "core-system"),
    deployables: items.filter((item) => item.kind === "deployable"),
  }, { headers: { "Cache-Control": "no-store" } });
}
