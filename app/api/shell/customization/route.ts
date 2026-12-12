import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { calculateShellStats, isEquipmentStructure, type StructureId } from "@/lib/shell";

export const dynamic = "force-dynamic";
type InstalledSystem = { id: string; structure: StructureId };
type Customization = { standardSystems: InstalledSystem[]; frameSpecs: string[]; coreSystemId: string | null };
function ready(item: { name?: string | null; reviewFlags?: string[] } | null) { return Boolean(item?.name && !(item.reviewFlags?.length)); }

function db() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function GET() {
  const { data, error } = await db().from("shells").select("customization").eq("id", 1).single();
  if (error) return NextResponse.json({ error: "Unable to load Shell customization." }, { status: 503 });
  return NextResponse.json(data.customization, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Customization must be an object." }, { status: 400 });
  const value = body as Record<string, unknown>;
  if (!Array.isArray(value.standardSystems) || !Array.isArray(value.frameSpecs) || !(typeof value.coreSystemId === "string" || value.coreSystemId === null)) {
    return NextResponse.json({ error: "Customization needs standardSystems, frameSpecs, and coreSystemId." }, { status: 400 });
  }
  if (value.standardSystems.length > 30 || value.frameSpecs.length > 4 || new Set(value.frameSpecs).size !== value.frameSpecs.length || value.frameSpecs.some((id) => typeof id !== "string")) {
    return NextResponse.json({ error: "Choose up to four distinct Frame Specs and valid installed systems." }, { status: 400 });
  }
  const installed: InstalledSystem[] = [];
  for (const candidate of value.standardSystems) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return NextResponse.json({ error: "Each Standard System needs an id and structure." }, { status: 400 });
    const entry = candidate as Record<string, unknown>;
    if (typeof entry.id !== "string" || !isEquipmentStructure(entry.structure)) return NextResponse.json({ error: "Choose a valid Standard System and equipment structure." }, { status: 400 });
    installed.push({ id: entry.id, structure: entry.structure });
  }

  const client = db();
  const requestedIds = [...new Set([...installed.map((item) => item.id), ...(value.frameSpecs as string[]), ...(typeof value.coreSystemId === "string" ? [value.coreSystemId] : [])])];
  const [{ data: shell, error: shellError }, { data: weapons, error: weaponError }, { data: catalogRows, error: catalogError }] = await Promise.all([
    client.from("shells").select("generation").eq("id", 1).single(),
    client.from("shell_equipment").select("shell_weapon_catalog(sp_cost)").eq("shell_id", 1),
    requestedIds.length ? client.from("shell_nonweapon_catalog_public").select("id,kind,name,sp_cost,details").in("id", requestedIds) : Promise.resolve({ data: [], error: null }),
  ]);
  if (shellError || weaponError || catalogError || !shell) return NextResponse.json({ error: "Unable to validate Shell capacity." }, { status: 503 });
  const catalog = new Map((catalogRows ?? []).map((row) => [row.id, { ...row, record: row.details as { name?: string | null; reviewFlags?: string[] } }]));
  const systemSp = installed.reduce((sum, item) => {
    const row = catalog.get(item.id);
    return row?.kind === "standard-system" && ready({ name: row.name, reviewFlags: row.record.reviewFlags }) ? sum + row.sp_cost : Number.NaN;
  }, 0);
  if (!Number.isFinite(systemSp) || installed.some((item) => catalog.get(item.id)?.kind !== "standard-system")) return NextResponse.json({ error: "Choose only fully converted Standard Systems." }, { status: 400 });
  if ((value.frameSpecs as string[]).some((id) => catalog.get(id)?.kind !== "frame-spec" || !ready(catalog.get(id) ? { name: catalog.get(id)!.name, reviewFlags: catalog.get(id)!.record.reviewFlags } : null))) return NextResponse.json({ error: "Choose only fully converted Frame Specs." }, { status: 400 });
  if (value.coreSystemId !== null && (catalog.get(value.coreSystemId as string)?.kind !== "core-system" || !ready(catalog.get(value.coreSystemId as string) ? { name: catalog.get(value.coreSystemId as string)!.name, reviewFlags: catalog.get(value.coreSystemId as string)!.record.reviewFlags } : null))) return NextResponse.json({ error: "Choose a fully converted Core System." }, { status: 400 });
  const weaponSp = (weapons ?? []).reduce((sum, row) => {
    const catalog = row.shell_weapon_catalog as unknown as { sp_cost: number } | null;
    return sum + (catalog?.sp_cost ?? 0);
  }, 0);
  const capacity = calculateShellStats(shell.generation as "W" | "X" | "Y" | "Z").systemPoints;
  if (weaponSp + systemSp > capacity) return NextResponse.json({ error: `The loadout would use ${weaponSp + systemSp} of ${capacity} SP.` }, { status: 409 });

  const customization: Customization = { standardSystems: installed, frameSpecs: value.frameSpecs as string[], coreSystemId: value.coreSystemId };
  const { data, error } = await client.rpc("shell_customization_save", { p_customization: customization });
  if (error) return NextResponse.json({ error: "Unable to save Shell customization." }, { status: 503 });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
