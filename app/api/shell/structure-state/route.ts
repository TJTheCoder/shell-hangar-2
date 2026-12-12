import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { CONDITION_RULES } from "@/lib/structure";
import { STRUCTURES } from "@/lib/shell";
import { resolveStructureSubstitution } from "@/lib/structure";

export const dynamic = "force-dynamic";

function client() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  const db = client();
  const [{ data: state, error: stateError }, { data: shell, error: shellError }] = await Promise.all([
    db.from("shell_structure_state").select("structures,temporary_hp,spares,max_spares,conditions,explosion_events,gossamer_veil,core_system_state,updated_at").eq("shell_id", 1).single(),
    db.from("shells").select("generation").eq("id", 1).single(),
  ]);
  if (stateError || shellError) return fail("Unable to load Shell structure state.", 503);
  return NextResponse.json({ structures: state.structures, temporaryHp: state.temporary_hp, spares: state.spares, maxSpares: state.max_spares, conditions: state.conditions, explosionEvents: state.explosion_events, gossamerVeil: state.gossamer_veil, coreSystemState: state.core_system_state, updatedAt: state.updated_at, generation: shell.generation }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return fail("Request body must be valid JSON."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("Request body must be an object.");
  const value = body as Record<string, unknown>;
  const db = client();

  if (value.action === "configure") {
    const temporaryHp = value.temporaryHp;
    const conditions = value.conditions;
    if (temporaryHp !== undefined && (!Number.isInteger(temporaryHp) || Number(temporaryHp) < 0)) return fail("Temporary HP must be a non-negative whole number.");
    if (conditions !== undefined && (!Array.isArray(conditions) || conditions.some((item) => !item || typeof item !== "object" || Array.isArray(item) || !(String((item as Record<string, unknown>).id) in CONDITION_RULES) || typeof (item as Record<string, unknown>).duration !== "string" || String((item as Record<string, unknown>).duration).length > 200))) return fail("Choose valid Shell conditions and duration notes.");
    const { data, error } = await db.rpc("shell_structure_state_configure", {
      p_temporary_hp: temporaryHp === undefined ? null : temporaryHp,
      p_conditions: conditions === undefined ? null : conditions,
    });
    if (error) return fail("Unable to update shared Shell state.", 400);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  }

  if (value.action === "destroy-equipment") {
    if (typeof value.instanceId !== "string" || !/^[0-9a-f-]{36}$/i.test(value.instanceId)) return fail("Choose an attached equipment item.");
    const { data, error } = await db.rpc("shell_structure_destroy_equipment", { p_instance: value.instanceId });
    if (error) return fail("Unable to destroy attached equipment.", 400);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  }

  if (value.action === "damage") {
    const target = value.target;
    const incoming = value.incomingDamage;
    if (typeof target !== "string" || !STRUCTURES.some((structure) => structure.id === target)) return fail("Choose a valid target structure.");
    if (!Number.isInteger(incoming) || Number(incoming) < 0) return fail("Damage must be a non-negative whole number.");
    const { data: current, error: currentError } = await db.from("shell_structure_state").select("structures").eq("shell_id", 1).single();
    if (currentError) return fail("Unable to read Shell structure state.", 503);
    const resolvedTarget = resolveStructureSubstitution({ structures: current.structures }, target as import("@/lib/shell").StructureId);
    const { data, error } = await db.rpc("shell_structure_damage", {
      p_target: resolvedTarget,
      p_incoming: incoming,
      p_equipment_instance: null,
    });
    if (error) return fail(error.message.includes("not exposed") ? error.message : "Unable to apply structural damage.", error.message.includes("not exposed") ? 409 : 400);
    return NextResponse.json({ ...data, resolution: { ...data.resolution, originalTarget: target, target: resolvedTarget } }, { headers: { "Cache-Control": "no-store" } });
  }

  if (value.action === "area-damage") {
    const faces = value.affectedFaces;
    const components = value.components;
    const validFaces = ["front", "left", "right", "back", "bottom", "top"];
    const validTypes = ["Acid", "Bludgeoning", "Cold", "Fire", "Force", "Lightning", "Necrotic", "Piercing", "Poison", "Psychic", "Radiant", "Slashing", "Thunder"];
    if (!Array.isArray(faces) || !faces.length || faces.length > 6 || faces.some((face) => !validFaces.includes(String(face))) || new Set(faces).size !== faces.length || !Array.isArray(components) || !components.length || components.some((item) => !item || typeof item !== "object" || !validTypes.includes(String((item as Record<string, unknown>).damageType)) || !Number.isInteger((item as Record<string, unknown>).amount) || Number((item as Record<string, unknown>).amount) < 0)) return fail("Choose distinct affected faces and valid post-save damage components.");
    const { data, error } = await db.rpc("shell_structure_area_damage", { p_faces: faces, p_components: components });
    if (error) return fail("Unable to resolve area damage.", 400);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  }

  if (value.action === "repair") {
    if (typeof value.target !== "string" || !STRUCTURES.some((structure) => structure.id === value.target)) return fail("Choose a valid structure to repair.");
    if (value.externalAssistance !== undefined && typeof value.externalAssistance !== "boolean") return fail("External assistance must be true or false.");
    const { data, error } = await db.rpc("shell_structure_repair", {
      p_target: value.target,
      p_external_assistance: value.externalAssistance === true,
    });
    if (error) {
      const conflict = /Spares|external assistance|cannot perform/i.test(error.message);
      return fail(conflict ? error.message : "Unable to repair structure.", conflict ? 409 : 400);
    }
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  }

  return fail("Invalid Shell state action.");
}
