import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isNoteView, type NoteView } from "@/lib/notes";

const createSchema = z.object({
  title: z.string().trim().max(200).optional(),
  content: z.string().max(200_000).optional(),
  folderId: z.string().uuid().nullable().optional(),
});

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

// GET /api/notes?view=all|pinned|archived|trash&q=search&folder=<id|none>
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const rawView = params.get("view");
  const view: NoteView = isNoteView(rawView) ? rawView : "all";
  const q = params.get("q")?.trim().slice(0, 100) ?? "";
  const folder = params.get("folder"); // uuid | "none" | null

  let query = supabase.from("notes").select("*").eq("user_id", user.id);

  if (view === "trash") {
    query = query.not("deleted_at", "is", null).order("deleted_at", { ascending: false });
  } else if (view === "archived") {
    query = query.eq("archived", true).is("deleted_at", null).order("pinned", { ascending: false }).order("updated_at", { ascending: false });
  } else if (view === "pinned") {
    query = query.eq("pinned", true).eq("archived", false).is("deleted_at", null).order("updated_at", { ascending: false });
  } else {
    query = query.eq("archived", false).is("deleted_at", null).order("pinned", { ascending: false }).order("updated_at", { ascending: false });
  }

  if (q) {
    // Basic text search on title/content.
    const pattern = `%${q.replace(/%/g, "\\%").replace(/_/g, "\\_")}%`;
    query = query.or(`title.ilike.${pattern},content.ilike.${pattern}`);
  }

  if (folder === "none") {
    query = query.is("folder_id", null);
  } else if (folder && /^[0-9a-f-]{36}$/i.test(folder)) {
    query = query.eq("folder_id", folder);
  }

  const { data: rows, error } = await query.limit(500);
  if (error) {
    console.error("[api/notes] GET failed", error);
    return NextResponse.json({ error: "Could not load your notes." }, { status: 500 });
  }

  // Counts (separate lightweight queries)
  const [allC, pinnedC, archivedC, trashC] = await Promise.all([
    supabase.from("notes").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("archived", false).is("deleted_at", null),
    supabase.from("notes").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("pinned", true).eq("archived", false).is("deleted_at", null),
    supabase.from("notes").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("archived", true).is("deleted_at", null),
    supabase.from("notes").select("id", { count: "exact", head: true }).eq("user_id", user.id).not("deleted_at", "is", null),
  ]);

  return NextResponse.json({
    notes: (rows ?? []).map(serialize),
    counts: {
      all: allC.count ?? 0,
      pinned: pinnedC.count ?? 0,
      archived: archivedC.count ?? 0,
      trash: trashC.count ?? 0,
    },
  });
}

// POST /api/notes
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const parsed = createSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid note data." }, { status: 400 });
  }

  const payload: Record<string, unknown> = {
    user_id: user.id,
    title: parsed.data.title || "Untitled note",
    content: parsed.data.content ?? "",
  };
  if (parsed.data.folderId !== undefined) payload.folder_id = parsed.data.folderId;

  const { data, error } = await supabase
    .from("notes")
    .insert(payload)
    .select("*")
    .single();

  if (error || !data) {
    console.error("[api/notes] POST failed", error);
    return NextResponse.json({ error: "Could not create the note." }, { status: 500 });
  }
  return NextResponse.json({ note: serialize(data) }, { status: 201 });
}
