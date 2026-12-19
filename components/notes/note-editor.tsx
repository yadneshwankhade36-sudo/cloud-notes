"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Archive,
  ArrowLeft,
  Check,
  Loader2,
  Pin,
  RotateCcw,
  Save,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatFullDate, wordCount, type NoteItem } from "@/lib/notes";
import { cn } from "@/lib/utils";

type SaveStatus = "saved" | "unsaved" | "saving" | "error";

interface NoteEditorProps {
  note: NoteItem;
  onClose: () => void;
  onSaveFields: (
    id: string,
    fields: { title: string; content: string },
  ) => Promise<NoteItem | null>;
  onPatch: (
    id: string,
    data: Partial<Pick<NoteItem, "pinned" | "archived">> & { trashed?: boolean },
  ) => Promise<NoteItem | null>;
  onDeletePermanently: (note: NoteItem) => void;
  notify: (message: string) => void;
}

export function NoteEditor({
  note,
  onClose,
  onSaveFields,
  onPatch,
  onDeletePermanently,
  notify,
}: NoteEditorProps) {
  const [current, setCurrent] = useState<NoteItem>(note);
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [confirmingPermanent, setConfirmingPermanent] = useState(false);

  const savedRef = useRef({ title: note.title, content: note.content });
  const savingRef = useRef(false);
  const titleRef = useRef(title);
  const contentRef = useRef(content);
  titleRef.current = title;
  contentRef.current = content;

  const inTrash = Boolean(current.deletedAt);
  const dirty =
    title !== savedRef.current.title || content !== savedRef.current.content;

  const saveNow = useCallback(async () => {
    if (savingRef.current) return;
    const nextTitle = titleRef.current.trim() || "Untitled note";
    const nextContent = contentRef.current;
    if (
      nextTitle === savedRef.current.title &&
      nextContent === savedRef.current.content
    ) {
      return;
    }
    savingRef.current = true;
    setStatus("saving");
    const updated = await onSaveFields(current.id, {
      title: nextTitle,
      content: nextContent,
    });
    savingRef.current = false;
    if (updated) {
      savedRef.current = { title: updated.title, content: updated.content };
      setCurrent(updated);
      // Reflect the server-normalised title (e.g. empty -> "Untitled note").
      if (titleRef.current.trim() !== updated.title) {
        setTitle(updated.title);
      }
      setStatus("saved");
    } else {
      setStatus("error");
    }
  }, [current.id, onSaveFields]);

  // Autosave with debounce while typing.
  useEffect(() => {
    if (inTrash) return;
    if (!dirty) return;
    setStatus("unsaved");
    const timer = window.setTimeout(() => {
      void saveNow();
    }, 900);
    return () => window.clearTimeout(timer);
  }, [title, content, dirty, inTrash, saveNow]);

  const handleClose = useCallback(async () => {
    if (!inTrash) await saveNow();
    onClose();
  }, [inTrash, saveNow, onClose]);

  const closeRef = useRef(handleClose);
  closeRef.current = handleClose;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") void closeRef.current();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleTogglePin() {
    const updated = await onPatch(current.id, { pinned: !current.pinned });
    if (updated) {
      setCurrent(updated);
      notify(updated.pinned ? "Note pinned" : "Note unpinned");
    }
  }

  async function handleToggleArchive() {
    const updated = await onPatch(current.id, { archived: !current.archived });
    if (updated) {
      notify(updated.archived ? "Note archived" : "Note unarchived");
      onClose();
    }
  }

  async function handleTrash() {
    const updated = await onPatch(current.id, { trashed: true });
    if (updated) {
      notify("Moved to Trash");
      onClose();
    }
  }

  async function handleRestore() {
    const updated = await onPatch(current.id, { trashed: false });
    if (updated) {
      setCurrent(updated);
      savedRef.current = { title: updated.title, content: updated.content };
      setTitle(updated.title);
      setContent(updated.content);
      setStatus("saved");
      notify("Note restored");
    }
  }

  const statusText =
    status === "saving"
      ? "Saving…"
      : status === "error"
        ? "Save failed — tap Save now"
        : status === "unsaved" || dirty
          ? "Unsaved changes"
          : "Saved";

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Note editor">
      <motion.button
        type="button"
        aria-label="Close editor"
        className="absolute inset-0 cursor-default bg-slate-950/45 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => void handleClose()}
      />

      <motion.div
        initial={{ x: 48, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 48, opacity: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="glass-strong absolute right-0 top-0 flex h-dvh w-full flex-col sm:max-w-2xl sm:rounded-l-[2rem]"
      >
        {/* Toolbar */}
        <div className="flex min-h-16 items-center gap-1.5 border-b border-slate-900/5 px-3 py-2 dark:border-white/10 sm:px-4">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void handleClose()}
            aria-label="Back to notes"
          >
            <ArrowLeft aria-hidden="true" />
            <span className="hidden sm:inline">Notes</span>
          </Button>

          <span
            role="status"
            aria-live="polite"
            className={cn(
              "ml-1 inline-flex min-w-0 items-center gap-1.5 text-xs font-medium sm:text-sm",
              status === "error"
                ? "text-red-600 dark:text-red-300"
                : status === "saved" && !dirty
                  ? "text-emerald-600 dark:text-emerald-300"
                  : "text-slate-500 dark:text-slate-400",
            )}
          >
            {status === "saving" ? (
              <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
            ) : status === "saved" && !dirty ? (
              <Check className="size-3.5 shrink-0" aria-hidden="true" />
            ) : null}
            <span className="truncate">{statusText}</span>
          </span>

          <div className="ml-auto flex items-center gap-1.5">
            {!inTrash ? (
              <>
                <IconToggle
                  label={current.pinned ? "Unpin note" : "Pin note"}
                  pressed={current.pinned}
                  onClick={() => void handleTogglePin()}
                >
                  <Pin className={cn("size-5", current.pinned && "fill-current")} aria-hidden="true" />
                </IconToggle>
                <IconToggle
                  label={current.archived ? "Unarchive note" : "Archive note"}
                  pressed={current.archived}
                  onClick={() => void handleToggleArchive()}
                >
                  <Archive className="size-5" aria-hidden="true" />
                </IconToggle>
              </>
            ) : null}
            <IconToggle
              label={inTrash ? "Delete permanently" : "Delete note"}
              pressed={false}
              danger
              onClick={() => {
                if (inTrash) {
                  setConfirmingPermanent(true);
                } else {
                  void handleTrash();
                }
              }}
            >
              <Trash2 className="size-5" aria-hidden="true" />
            </IconToggle>
          </div>
        </div>

        {inTrash ? (
          <div className="flex flex-wrap items-center gap-3 border-b border-red-300/40 bg-red-500/10 px-4 py-3 text-sm text-red-800 dark:border-red-400/20 dark:text-red-200 sm:px-6">
            <span className="inline-flex flex-1 items-center gap-2">
              <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
              This note is in Trash and is read-only.
            </span>
            <Button type="button" size="sm" variant="secondary" onClick={() => void handleRestore()}>
              <RotateCcw aria-hidden="true" /> Restore
            </Button>
          </div>
        ) : null}

        {confirmingPermanent ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 border-b border-red-300/40 bg-red-500/10 px-4 py-3 text-sm text-red-800 dark:border-red-400/20 dark:text-red-200 sm:px-6"
          >
            <span className="flex-1">
              Delete this note permanently? This cannot be undone.
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setConfirmingPermanent(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => onDeletePermanently(current)}
            >
              Delete forever
            </Button>
          </div>
        ) : null}

        {/* Editing surface */}
        <div className="scrollbar-thin flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-7">
          <label htmlFor="note-title" className="sr-only">
            Note title
          </label>
          <input
            id="note-title"
            type="text"
            value={title}
            disabled={inTrash}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled note"
            autoComplete="off"
            className="w-full border-b border-transparent bg-transparent pb-2 text-2xl font-bold tracking-tight text-slate-950 placeholder:text-slate-300 focus:border-brand-400 focus:outline-none disabled:opacity-70 dark:text-white dark:placeholder:text-slate-600"
          />

          <label htmlFor="note-content" className="sr-only">
            Note content
          </label>
          <textarea
            id="note-content"
            value={content}
            disabled={inTrash}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Start writing…"
            className="mt-3 min-h-[55dvh] w-full resize-none bg-transparent text-base leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none disabled:opacity-70 dark:text-slate-100 dark:placeholder:text-slate-600 sm:text-lg sm:leading-loose"
          />
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-900/5 px-4 py-3 dark:border-white/10 sm:px-6">
          <span className="text-xs leading-relaxed text-slate-400 dark:text-slate-500">
            Created {formatFullDate(current.createdAt)}
            <span aria-hidden="true"> · </span>
            Updated {formatFullDate(current.updatedAt)}
            <span aria-hidden="true"> · </span>
            {wordCount(content)} words
          </span>
          {!inTrash ? (
            <Button
              type="button"
              size="sm"
              className="ml-auto"
              disabled={!dirty || status === "saving"}
              onClick={() => void saveNow()}
            >
              {status === "saving" ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Save aria-hidden="true" />
              )}
              Save now
            </Button>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}

function IconToggle({
  label,
  pressed,
  danger = false,
  onClick,
  children,
}: {
  label: string;
  pressed: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className={cn(
        "inline-flex size-11 cursor-pointer items-center justify-center rounded-full transition active:scale-95",
        danger
          ? "text-red-600 hover:bg-red-500/10 dark:text-red-300"
          : pressed
            ? "neu-btn text-brand-700 dark:text-brand-200"
            : "text-slate-500 hover:bg-slate-900/5 hover:text-slate-800 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white",
      )}
    >
      {children}
    </button>
  );
}
