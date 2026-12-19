import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  name: z.string().trim().min(1).max(80),
  color: z.string().trim().max(20).optional(),
});

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const { data, error } = await supabase
    .from("folders")
    .select("id,name,color,created_at,updated_at")
    .eq("user_id", user.id)
    .order("name", { ascending: true });
  if (error) return NextResponse.json({ error: "Could not load folders." }, { status: 500 });
  return NextResponse.json({ folders: data ?? [] });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid folder data." }, { status: 400 });

  const { data, error } = await supabase
    .from("folders")
    .insert({ user_id: user.id, name: parsed.data.name, color: parsed.data.color ?? "#6366f1" })
    .select("id,name,color,created_at,updated_at")
    .single();
  if (error || !data) return NextResponse.json({ error: "Could not create folder." }, { status: 500 });
  return NextResponse.json({ folder: data }, { status: 201 });
}
