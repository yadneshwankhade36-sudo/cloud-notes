"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Archive,
  CheckCircle2,
  Cloud,
  FileText,
  FolderPlus,
  Loader2,
  Menu,
  Pin,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { NoteCard } from "@/components/notes/note-card";
import { NoteEditor } from "@/components/notes/note-editor";
import { SettingsPanel } from "./settings-panel";
import { Sidebar, type SidebarUser } from "@/components/sidebar/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { FolderItem, NoteItem, NoteView } from "@/lib/notes";

type PatchData = {
  title?: string;
  content?: string;
  pinned?: boolean;
  archived?: boolean;
  trashed?: boolean;
  folderId?: string | null;
};

const VIEW_META: Record<
  NoteView,
  { title: string; description: string; emptyTitle: string; emptyText: string; icon: typeof FileText }
> = {
  all: { title: "All Notes", description: "Recently updated first — pinned notes stay on top.", emptyTitle: "No notes yet", emptyText: "Create your first note and it will be saved to the cloud, ready on every device.", icon: FileText },
  pinned: { title: "Pinned", description: "Your most important notes, kept within reach.", emptyTitle: "Nothing pinned yet", emptyText: "Tap the pin on any note to keep it here.", icon: Pin },
  archived: { title: "Archived", description: "Out of the way, but never lost.", emptyTitle: "Archive is empty", emptyText: "Archive a note from its menu and it will rest here.", icon: Archive },
  trash: { title: "Trash", description: "Restore notes, or delete them permanently.", emptyTitle: "Trash is empty", emptyText: "Deleted notes land here first — nothing disappears by accident.", icon: Trash2 },
};

interface DashboardShellProps {
  user: SidebarUser;
  initialView: NoteView;
}

export function DashboardShell({ user, initialView }: DashboardShellProps) {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(user);
  const [view, setView] = useState<NoteView>(initialView);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [counts, setCounts] = useState<Record<NoteView, number>>({ all: 0, pinned: 0, archived: 0, trash: 0 });
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [activeFolder, setActiveFolder] = useState<string>("all"); // "all" | "none" | folderId
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [openNote, setOpenNote] = useState<NoteItem | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<NoteItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchFolders = useCallback(async () => {
    try {
      const res = await fetch("/api/folders", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.folders) setFolders(data.folders as FolderItem[]);
    } catch {
      // non-fatal
    }
  }, []);

  const fetchNotes = useCallback(async (nextView: NoteView, nextQuery: string, folder: string, quiet = false) => {
    if (!quiet) setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({ view: nextView });
      if (nextQuery.trim()) params.set("q", nextQuery.trim());
      if (folder !== "all") params.set("folder", folder);
      const response = await fetch(`/api/notes?${params.toString()}`, { cache: "no-store" });
      if (response.status === 401) {
        router.push("/login?next=/dashboard");
        return;
      }
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error ?? "Could not load your notes.");
      setNotes(data.notes as NoteItem[]);
      if (data.counts) setCounts(data.counts);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load your notes.");
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [router]);

  useEffect(() => { void fetchFolders(); }, [fetchFolders]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    void fetchNotes(view, debouncedQuery, activeFolder);
  }, [view, debouncedQuery, activeFolder, fetchNotes]);

  const patchNote = useCallback(async (id: string, data: PatchData): Promise<NoteItem | null> => {
    try {
      const response = await fetch(`/api/notes/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.note) {
        notify(payload?.error ?? "Could not save the note. Please try again.");
        return null;
      }
      const updated = payload.note as NoteItem;
      setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
      setOpenNote((prev) => (prev?.id === id ? updated : prev));
      return updated;
    } catch {
      notify("Network error. Please check your connection and try again.");
      return null;
    }
  }, [notify]);

  const refetchQuietly = useCallback(() => {
    void fetchNotes(view, debouncedQuery, activeFolder, true);
  }, [fetchNotes, view, debouncedQuery, activeFolder]);

  async function handleTogglePin(note: NoteItem) {
    const updated = await patchNote(note.id, { pinned: !note.pinned });
    if (updated) { notify(updated.pinned ? "Note pinned" : "Note unpinned"); refetchQuietly(); }
  }
  async function handleToggleArchive(note: NoteItem) {
    const updated = await patchNote(note.id, { archived: !note.archived });
    if (updated) { notify(updated.archived ? "Note archived" : "Note unarchived"); if (openNote?.id === note.id) setOpenNote(null); refetchQuietly(); }
  }
  async function handleTrash(note: NoteItem) {
    const updated = await patchNote(note.id, { trashed: true });
    if (updated) { notify("Moved to Trash"); if (openNote?.id === note.id) setOpenNote(null); refetchQuietly(); }
  }
  async function handleRestore(note: NoteItem) {
    const updated = await patchNote(note.id, { trashed: false });
    if (updated) { notify("Note restored"); refetchQuietly(); }
  }

  async function confirmPermanentDelete() {
    if (!confirmDelete) return;
    const target = confirmDelete;
    try {
      const response = await fetch(`/api/notes/${target.id}?permanent=1`, { method: "DELETE" });
      const payload = await response.json().catch(() => null);
      if (!response.ok) { notify(payload?.error ?? "Could not delete the note permanently."); return; }
      setConfirmDelete(null);
      if (openNote?.id === target.id) setOpenNote(null);
      notify("Note deleted permanently");
      refetchQuietly();
    } catch {
      notify("Network error. Please check your connection and try again.");
    }
  }

  async function handleCreateNote() {
    if (creating) return;
    setCreating(true);
    try {
      const body: Record<string, unknown> = {};
      if (activeFolder !== "all" && activeFolder !== "none") body.folderId = activeFolder;
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.note) { notify(payload?.error ?? "Could not create a note. Please try again."); return; }
      const created = payload.note as NoteItem;
      setOpenNote(created);
      if (view !== "all" || debouncedQuery) {
        setView("all"); setQuery(""); setDebouncedQuery(""); void fetchNotes("all", "", activeFolder);
      } else {
        setNotes((prev) => [created, ...prev]);
        setCounts((c) => ({ ...c, all: c.all + 1 }));
      }
    } catch {
      notify("Network error. Please check your connection and try again.");
    } finally {
      setCreating(false);
    }
  }

  async function handleCopyNote(note: NoteItem) {
    try {
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `${note.title} (copy)`, content: note.content, folderId: note.folderId }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.note) { notify(payload?.error ?? "Could not copy the note."); return; }
      notify("Note copied");
      if (view === "all") setNotes((prev) => [payload.note as NoteItem, ...prev]);
      refetchQuietly();
    } catch {
      notify("Network error. Please check your connection and try again.");
    }
  }

  async function handleCreateFolder() {
    const name = window.prompt("Folder name");
    if (!name || !name.trim()) return;
    try {
      const res = await fetch("/api/folders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { notify(data?.error ?? "Could not create folder."); return; }
      notify("Folder created");
      await fetchFolders();
    } catch {
      notify("Network error. Please check your connection and try again.");
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  function handleSelectView(next: NoteView) {
    setView(next); setSidebarOpen(false); setOpenNote(null);
  }

  const meta = VIEW_META[view];
  const isEmpty = !loading && !loadError && notes.length === 0;

  return (
    <div className="relative min-h-dvh">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <div className="glass sticky top-6 rounded-3xl p-4">
              <div className="mb-4 flex items-center justify-between gap-3 px-2">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet2-600 text-white shadow-glow">
                    <Cloud className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">Cloud Notes</span>
                </div>
                <ThemeToggle />
              </div>
              <Sidebar user={currentUser} view={view} counts={counts} onSelectView={handleSelectView} onOpenSettings={() => setSettingsOpen(true)} onSignOut={() => void handleSignOut()} />
              <div className="mt-4 border-t border-slate-900/5 pt-4 dark:border-white/10">
                <div className="mb-2 flex items-center justify-between px-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Folders</p>
                  <button type="button" onClick={() => void handleCreateFolder()} className="inline-flex size-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-900/5 dark:hover:bg-white/10" aria-label="Create folder">
                    <FolderPlus className="size-4" />
                  </button>
                </div>
                <div className="space-y-1">
                  <button type="button" onClick={() => setActiveFolder("all")} className={`w-full rounded-xl px-3 py-2 text-left text-sm ${activeFolder === "all" ? "bg-slate-900/5 font-semibold dark:bg-white/10" : "text-slate-600 dark:text-slate-300"}`}>All folders</button>
                  <button type="button" onClick={() => setActiveFolder("none")} className={`w-full rounded-xl px-3 py-2 text-left text-sm ${activeFolder === "none" ? "bg-slate-900/5 font-semibold dark:bg-white/10" : "text-slate-600 dark:text-slate-300"}`}>No folder</button>
                  {folders.map((f) => (
                    <button key={f.id} type="button" onClick={() => setActiveFolder(f.id)} className={`w-full rounded-xl px-3 py-2 text-left text-sm ${activeFolder === f.id ? "bg-slate-900/5 font-semibold dark:bg-white/10" : "text-slate-600 dark:text-slate-300"}`}>
                      <span className="inline-block size-2.5 rounded-full mr-2 align-middle" style={{ backgroundColor: f.color }} />
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          <div className="min-w-0">
            <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <button type="button" onClick={() => setSidebarOpen(true)} aria-label="Open menu" className="neu-btn mt-1 inline-flex size-11 shrink-0 items-center justify-center rounded-2xl text-slate-700 dark:text-slate-200 lg:hidden">
                  <Menu className="size-5" aria-hidden="true" />
                </button>
                <div>
                  <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Welcome back, {currentUser.name.split(" ")[0] || "there"}</p>
                  <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">{meta.title}</h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{meta.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="lg:hidden"><ThemeToggle /></div>
                <Button type="button" onClick={() => void handleCreateNote()} disabled={creating}>
                  {creating ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                  New note
                </Button>
              </div>
            </header>

            <div className="mb-5 flex flex-wrap gap-3">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <Input type="search" aria-label="Search notes" placeholder="Search notes…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-11" />
              </div>
              <div className="lg:hidden">
                <select value={activeFolder} onChange={(e) => setActiveFolder(e.target.value)} className="min-h-12 rounded-2xl border border-slate-200 bg-white/80 px-3 text-sm dark:border-white/10 dark:bg-slate-900/60">
                  <option value="all">All folders</option>
                  <option value="none">No folder</option>
                  {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
            </div>

            {loadError ? (
              <div role="alert" className="glass flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5 text-sm text-red-700 dark:text-red-300">
                <span className="flex items-center gap-2"><TriangleAlert className="size-4" aria-hidden="true" /> {loadError}</span>
                <Button type="button" variant="secondary" size="sm" onClick={() => void fetchNotes(view, debouncedQuery, activeFolder)}>Retry</Button>
              </div>
            ) : null}

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Loading notes">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="glass rounded-3xl p-5"><Skeleton className="mb-3 h-5 w-2/3" /><Skeleton className="mb-2 h-4 w-full" /><Skeleton className="mb-2 h-4 w-5/6" /><Skeleton className="h-4 w-1/3" /></div>
                ))}
              </div>
            ) : null}

            {isEmpty ? (
              <div className="glass flex flex-col items-center justify-center rounded-3xl px-6 py-16 text-center">
                <span className="mb-4 flex size-16 items-center justify-center rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-300">
                  <meta.icon className="size-8" aria-hidden="true" />
                </span>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">{debouncedQuery ? "No matching notes" : meta.emptyTitle}</h2>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {debouncedQuery ? `Nothing matched “${debouncedQuery}”. Try a different search.` : meta.emptyText}
                </p>
                {!debouncedQuery && view === "all" ? (
                  <Button type="button" className="mt-6" onClick={() => void handleCreateNote()}>
                    <Plus className="size-4" aria-hidden="true" /> Create your first note
                  </Button>
                ) : null}
              </div>
            ) : null}

            {!loading && !isEmpty ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <AnimatePresence initial={false}>
                  {notes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      view={view}
                      onOpen={(n) => setOpenNote(n)}
                      onTogglePin={(n) => void handleTogglePin(n)}
                      onToggleArchive={(n) => void handleToggleArchive(n)}
                      onTrash={(n) => void handleTrash(n)}
                      onRestore={(n) => void handleRestore(n)}
                      onDeletePermanently={(n) => setConfirmDelete(n)}
                      onCopy={(n) => void handleCopyNote(n)}
                    />
                  ))}
                </AnimatePresence>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {sidebarOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <motion.button type="button" aria-label="Close menu" className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSidebarOpen(false)} />
            <motion.div initial={{ x: -24, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -24, opacity: 0 }} transition={{ duration: 0.2 }} className="glass-strong absolute inset-y-0 left-0 w-[min(20rem,calc(100vw-2rem))] overflow-y-auto p-4">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet2-600 text-white shadow-glow"><Cloud className="size-5" aria-hidden="true" /></span>
                  <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">Cloud Notes</span>
                </div>
                <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close menu" className="neu-btn inline-flex size-10 items-center justify-center rounded-full text-slate-600 dark:text-slate-200"><X className="size-5" aria-hidden="true" /></button>
              </div>
              <Sidebar user={currentUser} view={view} counts={counts} onSelectView={handleSelectView} onOpenSettings={() => { setSidebarOpen(false); setSettingsOpen(true); }} onSignOut={() => void handleSignOut()} />
              <div className="mt-4 border-t border-slate-900/5 pt-4 dark:border-white/10">
                <div className="mb-2 flex items-center justify-between px-2">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Folders</p>
                  <button type="button" onClick={() => void handleCreateFolder()} className="inline-flex size-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-900/5 dark:hover:bg-white/10" aria-label="Create folder"><FolderPlus className="size-4" /></button>
                </div>
                <button type="button" onClick={() => { setActiveFolder("all"); setSidebarOpen(false); }} className={`w-full rounded-xl px-3 py-2 text-left text-sm ${activeFolder === "all" ? "bg-slate-900/5 font-semibold dark:bg-white/10" : "text-slate-600 dark:text-slate-300"}`}>All folders</button>
                <button type="button" onClick={() => { setActiveFolder("none"); setSidebarOpen(false); }} className={`w-full rounded-xl px-3 py-2 text-left text-sm ${activeFolder === "none" ? "bg-slate-900/5 font-semibold dark:bg-white/10" : "text-slate-600 dark:text-slate-300"}`}>No folder</button>
                {folders.map((f) => (
                  <button key={f.id} type="button" onClick={() => { setActiveFolder(f.id); setSidebarOpen(false); }} className={`w-full rounded-xl px-3 py-2 text-left text-sm ${activeFolder === f.id ? "bg-slate-900/5 font-semibold dark:bg-white/10" : "text-slate-600 dark:text-slate-300"}`}>
                    <span className="inline-block size-2.5 rounded-full mr-2 align-middle" style={{ backgroundColor: f.color }} />{f.name}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {openNote ? (
          <NoteEditor
            note={openNote}
            folders={folders}
            onClose={() => { setOpenNote(null); refetchQuietly(); }}
            onSaveFields={async (id, fields) => {
              const updated = await patchNote(id, fields);
              if (updated) refetchQuietly();
              return updated;
            }}
            onPatch={async (id, data) => {
              const updated = await patchNote(id, data);
              if (updated) refetchQuietly();
              return updated;
            }}
            onDeletePermanently={(n) => setConfirmDelete(n)}
            notify={notify}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {settingsOpen ? (
          <SettingsPanel
            user={{ name: currentUser.name, email: currentUser.email }}
            onClose={() => setSettingsOpen(false)}
            onUserUpdated={(name) => { setCurrentUser((u) => ({ ...u, name })); void fetchFolders(); }}
            onSignOut={() => void handleSignOut()}
            notify={notify}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {confirmDelete ? (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Delete note permanently">
            <motion.button type="button" aria-label="Cancel" className="absolute inset-0 bg-slate-950/45 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setConfirmDelete(null)} />
            <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.96, opacity: 0 }} className="glass-strong relative w-full max-w-md rounded-3xl p-6">
              <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-red-500/10 text-red-600 dark:text-red-300"><Trash2 className="size-6" aria-hidden="true" /></div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Delete permanently?</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">“{confirmDelete.title || "Untitled note"}” will be removed forever. This can’t be undone.</p>
              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <Button type="button" variant="secondary" onClick={() => setConfirmDelete(null)}>Cancel</Button>
                <Button type="button" variant="destructive" onClick={() => void confirmPermanentDelete()}>Delete forever</Button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[70] flex justify-center px-4">
        <AnimatePresence>
          {toast ? (
            <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }} className="glass-strong pointer-events-auto inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100">
              <CheckCircle2 className="size-4 text-emerald-500" aria-hidden="true" />
              {toast}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
