import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  color: z.string().trim().max(20).optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: Ctx) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid folder data." }, { status: 400 });

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.name !== undefined) patch.name = parsed.data.name;
  if (parsed.data.color !== undefined) patch.color = parsed.data.color;

  const { data, error } = await supabase
    .from("folders")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id,name,color,created_at,updated_at")
    .maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Folder not found." }, { status: 404 });
  return NextResponse.json({ folder: data });
}

export async function DELETE(_request: NextRequest, context: Ctx) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  const { error } = await supabase.from("folders").delete().eq("id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Could not delete folder." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
