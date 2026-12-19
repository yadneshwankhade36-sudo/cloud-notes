import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: Ctx) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;

  // Ensure note belongs to user (RLS also enforces, but be explicit)
  const { data: note } = await supabase
    .from("notes")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!note) return NextResponse.json({ error: "Note not found." }, { status: 404 });

  const { data, error } = await supabase
    .from("note_versions")
    .select("id,note_id,title,content,created_at")
    .eq("note_id", id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: "Could not load versions." }, { status: 500 });
  return NextResponse.json({
    versions: (data ?? []).map((v) => ({
      id: v.id,
      noteId: v.note_id,
      title: v.title,
      content: v.content ?? "",
      createdAt: v.created_at,
    })),
  });
}
