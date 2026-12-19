import { NextRequest, NextResponse } from "next/server";
import { and, count, desc, eq, ilike, isNotNull, isNull, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { notes, type NoteRow } from "@/lib/db/schema";
import { isNoteView, type NoteView } from "@/lib/notes";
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

function viewConditions(view: NoteView): SQL[] {
  switch (view) {
    case "trash":
      return [isNotNull(notes.deletedAt)];
    case "archived":
      return [eq(notes.archived, true), isNull(notes.deletedAt)];
    case "pinned":
      return [
        eq(notes.pinned, true),
        eq(notes.archived, false),
        isNull(notes.deletedAt),
      ];
    default:
      return [eq(notes.archived, false), isNull(notes.deletedAt)];
  }
}

function escapeLikePattern(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

const createSchema = z.object({
  title: z.string().trim().max(200).optional(),
  content: z.string().max(100_000).optional(),
});

// GET /api/notes?view=all|pinned|archived|trash&q=search
export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const params = request.nextUrl.searchParams;
  const rawView = params.get("view");
  const view: NoteView = isNoteView(rawView) ? rawView : "all";
  const q = params.get("q")?.trim().slice(0, 100) ?? "";

  const conditions: SQL[] = [eq(notes.userId, user.id), ...viewConditions(view)];
  if (q) {
    const pattern = `%${escapeLikePattern(q)}%`;
    conditions.push(
      or(ilike(notes.title, pattern), ilike(notes.content, pattern)) as SQL,
    );
  }
  const where = and(...conditions);

  const countWhere = (extra: SQL[]) =>
    and(eq(notes.userId, user.id), ...extra);

  try {
    const [rows, allRows, pinnedRows, archivedRows, trashRows] =
      await Promise.all([
        db
          .select()
          .from(notes)
          .where(where)
          .orderBy(
            ...(view === "trash"
              ? [desc(notes.deletedAt), desc(notes.updatedAt)]
              : [desc(notes.pinned), desc(notes.updatedAt)]),
          )
          .limit(500),
        db
          .select({ value: count() })
          .from(notes)
          .where(countWhere([eq(notes.archived, false), isNull(notes.deletedAt)])),
        db
          .select({ value: count() })
          .from(notes)
          .where(
            countWhere([
              eq(notes.pinned, true),
              eq(notes.archived, false),
              isNull(notes.deletedAt),
            ]),
          ),
        db
          .select({ value: count() })
          .from(notes)
          .where(countWhere([eq(notes.archived, true), isNull(notes.deletedAt)])),
        db
          .select({ value: count() })
          .from(notes)
          .where(countWhere([isNotNull(notes.deletedAt)])),
      ]);

    return NextResponse.json({
      notes: rows.map(serialize),
      counts: {
        all: allRows[0]?.value ?? 0,
        pinned: pinnedRows[0]?.value ?? 0,
        archived: archivedRows[0]?.value ?? 0,
        trash: trashRows[0]?.value ?? 0,
      },
    });
  } catch (error) {
    console.error("[api/notes] GET failed", error);
    return NextResponse.json(
      { error: "Could not load your notes. Please try again." },
      { status: 500 },
    );
  }
}

// POST /api/notes
export async function POST(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const parsed = createSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid note data." }, { status: 400 });
  }

  try {
    const [note] = await db
      .insert(notes)
      .values({
        userId: user.id,
        title: parsed.data.title || "Untitled note",
        content: parsed.data.content ?? "",
      })
      .returning();
    return NextResponse.json({ note: serialize(note) }, { status: 201 });
  } catch (error) {
    console.error("[api/notes] POST failed", error);
    return NextResponse.json(
      { error: "Could not create the note. Please try again." },
      { status: 500 },
    );
  }
}
