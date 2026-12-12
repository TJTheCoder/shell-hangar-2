import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { GOSSAMER_DAMAGE_TYPES } from "@/lib/gossamer-veil";
export const dynamic = "force-dynamic";
const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });
export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return fail("Request body must be valid JSON."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("Request body must be an object.");
  const value = body as Record<string, unknown>;
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  let rpc: string; let args: Record<string, unknown>;
  if (value.action === "activate") {
    if (typeof value.targetId !== "string" || value.targetId.trim().length < 1 || value.targetId.length > 120 || !Number.isInteger(value.targetDistanceFeet) || Number(value.targetDistanceFeet) < 0 || typeof value.saveSucceeded !== "boolean") return fail("Provide a valid target, distance, and Charisma save result.");
    rpc = "shell_gossamer_activate"; args = { p_target_id: value.targetId.trim(), p_distance_feet: value.targetDistanceFeet, p_save_succeeded: value.saveSucceeded };
  } else if (value.action === "dismiss") { rpc = "shell_gossamer_dismiss"; args = {};
  } else if (value.action === "distance") {
    if (!Number.isInteger(value.targetDistanceFeet) || Number(value.targetDistanceFeet) < 0) return fail("Distance must be a non-negative whole number.");
    rpc = "shell_gossamer_set_distance"; args = { p_distance_feet: value.targetDistanceFeet };
  } else if (value.action === "damage") {
    const comps = value.components;
    if (typeof value.sourceActorId !== "string" || value.sourceActorId.trim().length < 1 || value.sourceActorId.length > 120 || typeof value.targetParticipantId !== "string" || !["shell:1", "bound-target"].includes(value.targetParticipantId) || !Array.isArray(comps) || comps.length < 1 || comps.length > 13 || comps.some((item) => !item || typeof item !== "object" || !GOSSAMER_DAMAGE_TYPES.includes((item as { damageType: never }).damageType) || !Number.isInteger((item as { amount: number }).amount) || (item as { amount: number }).amount < 0)) return fail("Provide valid damage components and participant identifiers.");
    rpc = "shell_gossamer_damage"; args = { p_source_actor_id: value.sourceActorId.trim(), p_target_participant_id: value.targetParticipantId, p_components: comps };
  } else return fail("Invalid Gossamer Veil action.");
  const { data, error } = await db.rpc(rpc, args);
  if (error) { const conflict = /Suppressed|destroyed|active|range|saving throw|available|requires/i.test(error.message); return fail(error.message, conflict ? 409 : 400); }
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
