import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { notes, type NoteRow } from "@/lib/db/schema";
import { getSessionUser } from "@/lib/session";

function serialize(note: NoteRow) {
  return {
    id: note.id,
    userId: note.userId,
    title: note.title,
    content: note.content,
    pinned: note.pinned,
    archived: note.archived,
    deletedAt: note.deletedAt?.toISOString() ?? null,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
  };
}

const patchSchema = z.object({
  title: z.string().trim().max(200).optional(),
  content: z.string().max(100_000).optional(),
  pinned: z.boolean().optional(),
  archived: z.boolean().optional(),
  trashed: z.boolean().optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

// GET /api/notes/:id — scoped to the owner.
export async function GET(_request: NextRequest, context: RouteContext) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const { id } = await context.params;
  const [note] = await db
    .select()
    .from(notes)
    .where(and(eq(notes.id, id), eq(notes.userId, user.id)))
    .limit(1);
  if (!note) return NextResponse.json({ error: "Note not found." }, { status: 404 });
  return NextResponse.json({ note: serialize(note) });
}

// PATCH /api/notes/:id — every update is scoped to the owner.
export async function PATCH(request: NextRequest, context: RouteContext) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const { id } = await context.params;
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid note data." }, { status: 400 });
  }

  const data: Partial<NoteRow> = {};
  if (parsed.data.title !== undefined) {
    data.title = parsed.data.title || "Untitled note";
  }
  if (parsed.data.content !== undefined) data.content = parsed.data.content;
  if (parsed.data.pinned !== undefined) data.pinned = parsed.data.pinned;
  if (parsed.data.archived !== undefined) data.archived = parsed.data.archived;
  if (parsed.data.trashed !== undefined) {
    data.deletedAt = parsed.data.trashed ? new Date() : null;
    if (parsed.data.trashed) data.archived = false;
  }
  data.updatedAt = new Date();

  try {
    const [note] = await db
      .update(notes)
      .set(data)
      .where(and(eq(notes.id, id), eq(notes.userId, user.id)))
      .returning();
    if (!note) {
      return NextResponse.json({ error: "Note not found." }, { status: 404 });
    }
    return NextResponse.json({ note: serialize(note) });
  } catch (error) {
    console.error("[api/notes/:id] PATCH failed", error);
    return NextResponse.json(
      { error: "Could not save the note. Please try again." },
      { status: 500 },
    );
  }
}

// DELETE /api/notes/:id            -> move to Trash (soft delete)
// DELETE /api/notes/:id?permanent=1 -> permanently delete a trashed note
export async function DELETE(request: NextRequest, context: RouteContext) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });

  const { id } = await context.params;
  const permanent = request.nextUrl.searchParams.get("permanent") === "1";

  try {
    if (permanent) {
      const deleted = await db
        .delete(notes)
        .where(
          and(
            eq(notes.id, id),
            eq(notes.userId, user.id),
            isNotNull(notes.deletedAt),
          ),
        )
        .returning({ id: notes.id });
      if (deleted.length === 0) {
        return NextResponse.json(
          { error: "Note not found in Trash." },
          { status: 404 },
        );
      }
      return NextResponse.json({ ok: true, permanent: true });
    }

    const updated = await db
      .update(notes)
      .set({ deletedAt: new Date(), archived: false, updatedAt: new Date() })
      .where(and(eq(notes.id, id), eq(notes.userId, user.id)))
      .returning({ id: notes.id });
    if (updated.length === 0) {
      return NextResponse.json({ error: "Note not found." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, permanent: false });
  } catch (error) {
    console.error("[api/notes/:id] DELETE failed", error);
    return NextResponse.json(
      { error: "Could not delete the note. Please try again." },
      { status: 500 },
    );
  }
}
