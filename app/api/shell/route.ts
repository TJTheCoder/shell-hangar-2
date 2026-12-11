import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { isGeneration, validateShellName } from "@/lib/shell";

export const dynamic = "force-dynamic";

function createClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export async function GET() {
  const { data, error } = await createClient()
    .from("shells")
    .select("name,generation,updated_at")
    .eq("id", 1)
    .single();
  if (error) return NextResponse.json({ error: "Unable to load the shared Shell." }, { status: 503 });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Request body must be an object." }, { status: 400 });
  }
  const { name, generation } = body as Record<string, unknown>;
  if (!validateShellName(name)) return NextResponse.json({ error: "Name must contain 1–100 characters." }, { status: 400 });
  if (!isGeneration(generation)) return NextResponse.json({ error: "Choose a valid generation." }, { status: 400 });

  const { data, error } = await createClient()
    .from("shells")
    .update({ name: name.trim(), generation })
    .eq("id", 1)
    .select("name,generation,updated_at")
    .single();
  if (error) return NextResponse.json({ error: "Unable to save the shared Shell." }, { status: 503 });
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
