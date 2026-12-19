import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

function serialize(row: any) {
  return {
    id: row.id,
    userId: row.user_id,
    folderId: row.folder_id ?? null,
    title: row.title,
    content: row.content ?? "",
    pinned: Boolean(row.pinned),
    archived: Boolean(row.archived),
    deletedAt: row.deleted_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const patchSchema = z.object({
  title: z.string().trim().max(200).optional(),
  content: z.string().max(200_000).optional(),
  pinned: z.boolean().optional(),
  archived: z.boolean().optional(),
  trashed: z.boolean().optional(),
  folderId: z.string().uuid().nullable().optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const { id } = await context.params;
  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) return NextResponse.json({ error: "Note not found." }, { status: 404 });
  return NextResponse.json({ note: serialize(data) });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const { id } = await context.params;
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid note data." }, { status: 400 });
  }

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.title !== undefined) patch.title = parsed.data.title || "Untitled note";
  if (parsed.data.content !== undefined) patch.content = parsed.data.content;
  if (parsed.data.pinned !== undefined) patch.pinned = parsed.data.pinned;
  if (parsed.data.archived !== undefined) patch.archived = parsed.data.archived;
  if (parsed.data.folderId !== undefined) patch.folder_id = parsed.data.folderId;
  if (parsed.data.trashed !== undefined) {
    patch.deleted_at = parsed.data.trashed ? new Date().toISOString() : null;
    if (parsed.data.trashed) patch.archived = false;
  }

  const { data, error } = await supabase
    .from("notes")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .maybeSingle();

  if (error || !data) {
    console.error("[api/notes/:id] PATCH failed", error);
    return NextResponse.json({ error: "Could not save the note." }, { status: error ? 500 : 404 });
  }
  return NextResponse.json({ note: serialize(data) });
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const { id } = await context.params;
  const permanent = request.nextUrl.searchParams.get("permanent") === "1";

  if (permanent) {
    const { data, error } = await supabase
      .from("notes")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)
      .not("deleted_at", "is", null)
      .select("id");
    if (error) {
      console.error("[api/notes/:id] DELETE failed", error);
      return NextResponse.json({ error: "Could not delete the note." }, { status: 500 });
    }
    if (!data || data.length === 0) {
      return NextResponse.json({ error: "Note not found in Trash." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, permanent: true });
  }

  const { data, error } = await supabase
    .from("notes")
    .update({ deleted_at: new Date().toISOString(), archived: false, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");
  if (error) {
    console.error("[api/notes/:id] DELETE failed", error);
    return NextResponse.json({ error: "Could not delete the note." }, { status: 500 });
  }
  if (!data || data.length === 0) {
    return NextResponse.json({ error: "Note not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, permanent: false });
}
