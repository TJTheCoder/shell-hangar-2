import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.from("shell_weapon_catalog")
    .select("weapon_id,fantasy_name,weight_class,sp_cost,details")
    .order("fantasy_name");
  if (error) return Response.json({ error: "Unable to load the converted weapon catalog." }, { status: 503 });
  const weapons = data.map((row) => ({
    id: row.weapon_id,
    name: row.fantasy_name,
    weightClass: row.weight_class,
    spCost: row.sp_cost,
    ...row.details,
  }));
  return Response.json(weapons, { headers: { "Cache-Control": "public, max-age=3600" } });
}
