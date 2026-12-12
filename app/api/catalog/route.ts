import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import frameSpecIdentities from "@/data/frame-spec-logical-identities.json";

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
  const logicalIds = new Map<string, string>();
  for (const [logicalId, sourceIds] of Object.entries(frameSpecIdentities.groups)) {
    for (const sourceId of sourceIds) logicalIds.set(sourceId, logicalId);
  }
  const items = ((data ?? []) as unknown as CatalogDbRow[]).map((row) => ({ ...(row.details ?? {}), id: row.id, kind: row.kind, name: row.name, spCost: row.sp_cost, logicalId: logicalIds.get(row.id) ?? row.id }));
  const frameGroups = new Map<string, typeof items>();
  for (const item of items.filter((entry) => entry.kind === "frame-spec")) {
    const group = frameGroups.get(item.logicalId) ?? [];
    group.push(item);
    frameGroups.set(item.logicalId, group);
  }
  const frameSpecs = [...frameGroups.entries()].map(([logicalId, group]) => {
    const sources = group.sort((a, b) => a.id.localeCompare(b.id));
    return { ...sources[0], logicalId, sourceIds: sources.map((source) => source.id) };
  });
  return NextResponse.json({
    standardSystems: items.filter((item) => item.kind === "standard-system"),
    frameSpecs,
    coreSystems: items.filter((item) => item.kind === "core-system"),
    deployables: items.filter((item) => item.kind === "deployable"),
  }, { headers: { "Cache-Control": "no-store" } });
}
