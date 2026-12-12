import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const dynamic = "force-dynamic";
export async function GET() {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.from("shell_action_catalog").select("payload").order("sort_order");
  if (error) return NextResponse.json({ error: "Universal action catalog unavailable." }, { status: 503 });
  return NextResponse.json((data ?? []).map((row) => row.payload), { headers: { "Cache-Control": "no-store" } });
}
