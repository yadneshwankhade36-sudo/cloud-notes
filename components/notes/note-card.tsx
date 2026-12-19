"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Archive,
  Clock,
  FilePen,
  MoreHorizontal,
  Pin,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatFullDate, formatRelativeTime, type NoteItem, type NoteView } from "@/lib/notes";
import { cn } from "@/lib/utils";

interface NoteCardProps {
  note: NoteItem;
  view: NoteView;
  onOpen: (note: NoteItem) => void;
  onTogglePin: (note: NoteItem) => void;
  onToggleArchive: (note: NoteItem) => void;
  onTrash: (note: NoteItem) => void;
  onRestore: (note: NoteItem) => void;
  onDeletePermanently: (note: NoteItem) => void;
  onCopy?: (note: NoteItem) => void;
}

export function NoteCard({
  note,
  view,
  onOpen,
  onTogglePin,
  onToggleArchive,
  onTrash,
  onRestore,
  onDeletePermanently,
  onCopy,
}: NoteCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const inTrash = Boolean(note.deletedAt);
  const preview = note.content.trim() || "No content yet. Tap to start writing…";

  function run(action: () => void) {
    setMenuOpen(false);
    action();
  }

  return (
    <motion.article
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className={cn(
        "glass group relative flex min-h-44 cursor-pointer flex-col rounded-3xl p-5 transition-transform duration-200 hover:-translate-y-1",
        inTrash && "opacity-75",
      )}
      onClick={() => onOpen(note)}
    >
      <div className="mb-2 flex items-start gap-2">
        <h3 className="min-w-0 flex-1 truncate text-base font-bold text-slate-900 dark:text-white">
          {note.title || "Untitled note"}
        </h3>
        <button
          type="button"
          aria-label={note.pinned ? "Unpin note" : "Pin note"}
          aria-pressed={note.pinned}
          title={note.pinned ? "Unpin" : "Pin"}
          onClick={(e) => {
            e.stopPropagation();
            onTogglePin(note);
          }}
          className={cn(
            "neu-btn inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full transition",
            note.pinned
              ? "text-brand-700 dark:text-brand-200"
              : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200",
          )}
        >
          <Pin
            className={cn("size-4", note.pinned && "fill-current")}
            aria-hidden="true"
          />
        </button>

        <div className="relative shrink-0">
          <button
            type="button"
            aria-label={`More options for ${note.title || "note"}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
            }}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-900/5 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-slate-200"
          >
            <MoreHorizontal className="size-5" aria-hidden="true" />
          </button>

          {menuOpen ? (
            <>
              <button
                type="button"
                aria-label="Close menu"
                className="fixed inset-0 z-20 cursor-default bg-transparent"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen(false);
                }}
              />
              <div
                role="menu"
                aria-label="Note options"
                className="glass-strong absolute right-0 top-11 z-30 w-56 rounded-2xl p-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                <MenuItem
                  icon={<FilePen className="size-4" aria-hidden="true" />}
                  label="Open"
                  onClick={() => run(() => onOpen(note))}
                />
                {onCopy ? (
                  <MenuItem
                    icon={<FilePen className="size-4" aria-hidden="true" />}
                    label="Copy"
                    onClick={() => run(() => onCopy(note))}
                  />
                ) : null}
                <MenuItem
                  icon={<Pin className="size-4" aria-hidden="true" />}
                  label={note.pinned ? "Unpin" : "Pin"}
                  onClick={() => run(() => onTogglePin(note))}
                />
                {!inTrash ? (
                  <>
                    <MenuItem
                      icon={<Archive className="size-4" aria-hidden="true" />}
                      label={note.archived ? "Unarchive" : "Archive"}
                      onClick={() => run(() => onToggleArchive(note))}
                    />
                    <MenuItem
                      icon={<Trash2 className="size-4" aria-hidden="true" />}
                      label="Delete"
                      danger
                      onClick={() => run(() => onTrash(note))}
                    />
                  </>
                ) : (
                  <>
                    <MenuItem
                      icon={<RotateCcw className="size-4" aria-hidden="true" />}
                      label="Restore"
                      onClick={() => run(() => onRestore(note))}
                    />
                    <MenuItem
                      icon={<Trash2 className="size-4" aria-hidden="true" />}
                      label="Delete permanently"
                      danger
                      onClick={() => run(() => onDeletePermanently(note))}
                    />
                  </>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>

      <p className="line-clamp-4 flex-1 whitespace-pre-line text-sm leading-relaxed text-slate-500 dark:text-slate-400">
        {preview}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-500"
          title={`Created ${formatFullDate(note.createdAt)}`}
        >
          <Clock className="size-3.5" aria-hidden="true" />
          {inTrash
            ? `Trashed ${formatRelativeTime(note.deletedAt as string)}`
            : `Updated ${formatRelativeTime(note.updatedAt)}`}
        </span>
        {note.pinned && !inTrash ? <Badge>Pinned</Badge> : null}
        {note.archived && !inTrash ? <Badge>Archived</Badge> : null}
        {inTrash && view === "trash" ? <Badge className="border-red-300/50 bg-red-500/10 text-red-700 dark:text-red-300">Trash</Badge> : null}
      </div>
    </motion.article>
  );
}

function MenuItem({
  icon,
  label,
  danger = false,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left text-sm font-medium transition",
        danger
          ? "text-red-700 hover:bg-red-500/10 dark:text-red-300"
          : "text-slate-700 hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
