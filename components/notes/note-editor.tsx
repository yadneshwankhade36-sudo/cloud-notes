"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Archive,
  ArrowLeft,
  Check,
  Copy,
  History,
  Loader2,
  Pin,
  RotateCcw,
  Save,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatFullDate, wordCount, type FolderItem, type NoteItem, type NoteVersionItem } from "@/lib/notes";
import { cn } from "@/lib/utils";

type SaveStatus = "saved" | "unsaved" | "saving" | "error";

interface NoteEditorProps {
  note: NoteItem;
  folders: FolderItem[];
  onClose: () => void;
  onSaveFields: (
    id: string,
    fields: { title: string; content: string; folderId?: string | null },
  ) => Promise<NoteItem | null>;
  onPatch: (
    id: string,
    data: Partial<Pick<NoteItem, "pinned" | "archived" | "folderId">> & { trashed?: boolean },
  ) => Promise<NoteItem | null>;
  onDeletePermanently: (note: NoteItem) => void;
  notify: (message: string) => void;
}

export function NoteEditor({
  note,
  folders,
  onClose,
  onSaveFields,
  onPatch,
  onDeletePermanently,
  notify,
}: NoteEditorProps) {
  const [current, setCurrent] = useState<NoteItem>(note);
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [folderId, setFolderId] = useState<string>(note.folderId ?? "");
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [confirmingPermanent, setConfirmingPermanent] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [versions, setVersions] = useState<NoteVersionItem[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);

  const savedRef = useRef({ title: note.title, content: note.content, folderId: note.folderId ?? "" });
  const savingRef = useRef(false);
  const titleRef = useRef(title);
  const contentRef = useRef(content);
  const folderRef = useRef(folderId);
  titleRef.current = title;
  contentRef.current = content;
  folderRef.current = folderId;

  const inTrash = Boolean(current.deletedAt);
  const dirty =
    title !== savedRef.current.title ||
    content !== savedRef.current.content ||
    folderId !== savedRef.current.folderId;

  const saveNow = useCallback(async () => {
    if (savingRef.current) return;
    const nextTitle = titleRef.current.trim() || "Untitled note";
    const nextContent = contentRef.current;
    const nextFolder = folderRef.current || null;
    if (
      nextTitle === savedRef.current.title &&
      nextContent === savedRef.current.content &&
      (nextFolder ?? "") === savedRef.current.folderId
    ) {
      return;
    }
    savingRef.current = true;
    setStatus("saving");
    const updated = await onSaveFields(current.id, {
      title: nextTitle,
      content: nextContent,
      folderId: nextFolder,
    });
    savingRef.current = false;
    if (updated) {
      savedRef.current = { title: updated.title, content: updated.content, folderId: updated.folderId ?? "" };
      setCurrent(updated);
      if (titleRef.current.trim() !== updated.title) setTitle(updated.title);
      setFolderId(updated.folderId ?? "");
      setStatus("saved");
    } else {
      setStatus("error");
    }
  }, [current.id, onSaveFields]);

  useEffect(() => {
    if (inTrash) return;
    if (!dirty) return;
    setStatus("unsaved");
    const timer = window.setTimeout(() => { void saveNow(); }, 900);
    return () => window.clearTimeout(timer);
  }, [title, content, folderId, dirty, inTrash, saveNow]);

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

  async function loadVersions() {
    setLoadingVersions(true);
    try {
      const res = await fetch(`/api/notes/${current.id}/versions`, { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.versions) setVersions(data.versions as NoteVersionItem[]);
      else notify(data?.error ?? "Could not load version history.");
    } catch {
      notify("Could not load version history.");
    } finally {
      setLoadingVersions(false);
    }
  }

  async function handleToggleHistory() {
    const next = !showHistory;
    setShowHistory(next);
    if (next && versions.length === 0) await loadVersions();
  }

  async function handleTogglePin() {
    const updated = await onPatch(current.id, { pinned: !current.pinned });
    if (updated) { setCurrent(updated); notify(updated.pinned ? "Note pinned" : "Note unpinned"); }
  }
  async function handleToggleArchive() {
    const updated = await onPatch(current.id, { archived: !current.archived });
    if (updated) { setCurrent(updated); notify(updated.archived ? "Note archived" : "Note unarchived"); }
  }
  async function handleTrash() {
    const updated = await onPatch(current.id, { trashed: true });
    if (updated) { notify("Moved to Trash"); onClose(); }
  }
  async function handleRestore() {
    const updated = await onPatch(current.id, { trashed: false });
    if (updated) { setCurrent(updated); notify("Note restored"); }
  }
  async function handleCopy() {
    const text = `${title}\n\n${content}`.trim();
    try {
      await navigator.clipboard.writeText(text);
      notify("Note copied to clipboard");
    } catch {
      notify("Could not copy to clipboard.");
    }
  }

  function restoreVersion(v: NoteVersionItem) {
    setTitle(v.title);
    setContent(v.content);
    setShowHistory(false);
    notify("Version restored into editor (save to keep it).");
  }

  const statusNode = {
    saved: <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-300"><Check className="size-4" aria-hidden="true" /> Saved</span>,
    unsaved: <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-300">Unsaved changes</span>,
    saving: <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400"><Loader2 className="size-4 animate-spin" aria-hidden="true" /> Saving…</span>,
    error: <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-300"><TriangleAlert className="size-4" aria-hidden="true" /> Save failed</span>,
  }[status];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Note editor">
      <motion.button type="button" aria-label="Close editor" className="absolute inset-0 cursor-default bg-slate-950/45 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => void handleClose()} />
      <motion.div initial={{ y: 32, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 32, opacity: 0 }} transition={{ duration: 0.2, ease: "easeOut" }} className="glass-strong relative flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[2rem] sm:rounded-[2rem]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-900/5 px-4 py-3 dark:border-white/10 sm:px-6">
          <button type="button" onClick={() => void handleClose()} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl px-2 text-sm font-semibold text-slate-600 hover:bg-slate-900/5 dark:text-slate-300 dark:hover:bg-white/10">
            <ArrowLeft className="size-4" aria-hidden="true" /> Back
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <select value={folderId} onChange={(e) => setFolderId(e.target.value)} disabled={inTrash} className="min-h-10 rounded-xl border border-slate-200 bg-white/80 px-3 text-sm dark:border-white/10 dark:bg-slate-900/60">
              <option value="">No folder</option>
              {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <button type="button" onClick={() => void handleCopy()} className="neu-btn inline-flex size-10 items-center justify-center rounded-full text-slate-600 dark:text-slate-200" aria-label="Copy note" title="Copy"><Copy className="size-4" /></button>
            <button type="button" onClick={() => void handleToggleHistory()} className={cn("neu-btn inline-flex size-10 items-center justify-center rounded-full", showHistory ? "text-brand-700 dark:text-brand-200" : "text-slate-600 dark:text-slate-200")} aria-label="Version history" title="Version history"><History className="size-4" /></button>
            <button type="button" onClick={() => void handleTogglePin()} className={cn("neu-btn inline-flex size-10 items-center justify-center rounded-full", current.pinned ? "text-brand-700 dark:text-brand-200" : "text-slate-600 dark:text-slate-200")} aria-label={current.pinned ? "Unpin note" : "Pin note"} aria-pressed={current.pinned}><Pin className={cn("size-4", current.pinned && "fill-current")} /></button>
            {!inTrash ? (
              <>
                <button type="button" onClick={() => void handleToggleArchive()} className="neu-btn inline-flex size-10 items-center justify-center rounded-full text-slate-600 dark:text-slate-200" aria-label={current.archived ? "Unarchive note" : "Archive note"}><Archive className="size-4" /></button>
                <button type="button" onClick={() => void handleTrash()} className="neu-btn inline-flex size-10 items-center justify-center rounded-full text-red-600 dark:text-red-300" aria-label="Move to trash"><Trash2 className="size-4" /></button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => void handleRestore()} className="neu-btn inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold text-slate-700 dark:text-slate-200"><RotateCcw className="size-4" /> Restore</button>
                <button type="button" onClick={() => { if (confirmingPermanent) onDeletePermanently(current); else setConfirmingPermanent(true); }} className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700">
                  <Trash2 className="size-4" /> {confirmingPermanent ? "Confirm delete forever" : "Delete forever"}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="scrollbar-thin flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
          {inTrash ? (
            <p className="mb-4 rounded-2xl border border-amber-300/60 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:border-amber-400/20 dark:text-amber-200">This note is in Trash. Restore it to edit.</p>
          ) : null}

          {showHistory ? (
            <div className="mb-5 rounded-2xl border border-slate-200 bg-white/70 p-4 dark:border-white/10 dark:bg-slate-900/40">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Version history</h3>
                <button type="button" onClick={() => void loadVersions()} className="text-xs font-medium text-brand-700 hover:underline dark:text-brand-300">Refresh</button>
              </div>
              {loadingVersions ? <p className="text-sm text-slate-500">Loading…</p> : null}
              {!loadingVersions && versions.length === 0 ? <p className="text-sm text-slate-500">No previous versions yet. Versions are saved automatically when you edit a note.</p> : null}
              <div className="space-y-2">
                {versions.map((v) => (
                  <div key={v.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 px-3 py-2 dark:border-white/10">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{v.title || "Untitled note"}</p>
                      <p className="text-xs text-slate-500">{formatFullDate(v.createdAt)}</p>
                    </div>
                    <Button type="button" size="sm" variant="secondary" onClick={() => restoreVersion(v)}>Restore</Button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <label htmlFor="note-title" className="sr-only">Note title</label>
          <input id="note-title" type="text" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} disabled={inTrash} placeholder="Untitled note" className="w-full bg-transparent text-3xl font-extrabold tracking-tight text-slate-900 outline-none placeholder:text-slate-300 disabled:cursor-not-allowed dark:text-white dark:placeholder:text-slate-600 sm:text-4xl" />

          <label htmlFor="note-content" className="sr-only">Note content</label>
          <textarea id="note-content" value={content} onChange={(e) => setContent(e.target.value)} disabled={inTrash} placeholder="Start writing…" className="mt-5 min-h-[45dvh] w-full resize-none bg-transparent text-base leading-relaxed text-slate-700 outline-none placeholder:text-slate-400 disabled:cursor-not-allowed dark:text-slate-200 dark:placeholder:text-slate-500 sm:min-h-[50vh]" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-900/5 px-5 py-3 text-xs text-slate-500 dark:text-slate-400 sm:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span aria-live="polite">{statusNode}</span>
            <span>{wordCount(content)} words</span>
            <span>Last saved {formatFullDate(current.updatedAt)}</span>
          </div>
          {!inTrash ? (
            <Button type="button" size="sm" variant="secondary" onClick={() => void saveNow()} disabled={!dirty || status === "saving"}>
              <Save className="size-4" aria-hidden="true" /> Save now
            </Button>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}
