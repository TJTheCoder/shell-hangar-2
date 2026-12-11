import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isEquipmentStructure } from "@/lib/shell";

export const dynamic = "force-dynamic";

function client() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function GET() {
  const { data, error } = await client().from("shell_equipment")
    .select("id,structure,weapon_id,created_at,shell_weapon_catalog(fantasy_name,weight_class,sp_cost)")
    .eq("shell_id", 1).order("created_at");
  if (error) return NextResponse.json({ error: "Unable to load Shell equipment." }, { status: 503 });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Request body must be an object." }, { status: 400 });
  const { action, weaponId, structure, instanceId } = body as Record<string, unknown>;
  if (!(["equip", "move", "unequip"] as unknown[]).includes(action)) return NextResponse.json({ error: "Invalid equipment action." }, { status: 400 });
  if ((action === "equip" || action === "move") && !isEquipmentStructure(structure)) return NextResponse.json({ error: "Choose an equipment structure." }, { status: 400 });
  if (action === "equip" && (typeof weaponId !== "string" || weaponId.length > 160)) return NextResponse.json({ error: "Choose a weapon." }, { status: 400 });
  if (action !== "equip" && (typeof instanceId !== "string" || !/^[0-9a-f-]{36}$/i.test(instanceId))) return NextResponse.json({ error: "Choose an equipped item." }, { status: 400 });

  const { data, error } = await client().rpc("shell_equipment_change", {
    p_action: action,
    p_instance: typeof instanceId === "string" ? instanceId : null,
    p_weapon_id: typeof weaponId === "string" ? weaponId : null,
    p_structure: typeof structure === "string" ? structure : null,
  });
  if (error) return NextResponse.json({ error: error.message.includes("Not enough System Points") ? error.message : "Unable to change equipment." }, { status: error.message.includes("Not enough System Points") ? 409 : 400 });
  return NextResponse.json(data);
}
