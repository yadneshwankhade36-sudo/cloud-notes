"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  Archive,
  CheckCircle2,
  Cloud,
  FileText,
  Loader2,
  Menu,
  Pin,
  Plus,
  Search,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { signOut } from "@/lib/auth-client";
import { NoteCard } from "@/components/notes/note-card";
import { NoteEditor } from "@/components/notes/note-editor";
import { SettingsPanel } from "./settings-panel";
import { Sidebar, type SidebarUser } from "@/components/sidebar/sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { NoteItem, NoteView } from "@/lib/notes";

type PatchData = {
  title?: string;
  content?: string;
  pinned?: boolean;
  archived?: boolean;
  trashed?: boolean;
};

const VIEW_META: Record<
  NoteView,
  { title: string; description: string; emptyTitle: string; emptyText: string; icon: typeof FileText }
> = {
  all: {
    title: "All Notes",
    description: "Recently updated first — pinned notes stay on top.",
    emptyTitle: "No notes yet",
    emptyText: "Create your first note and it will be saved to the cloud, ready on every device.",
    icon: FileText,
  },
  pinned: {
    title: "Pinned",
    description: "Your most important notes, kept within reach.",
    emptyTitle: "Nothing pinned yet",
    emptyText: "Tap the pin on any note to keep it here.",
    icon: Pin,
  },
  archived: {
    title: "Archived",
    description: "Out of the way, but never lost.",
    emptyTitle: "Archive is empty",
    emptyText: "Archive a note from its menu and it will rest here.",
    icon: Archive,
  },
  trash: {
    title: "Trash",
    description: "Restore notes, or delete them permanently.",
    emptyTitle: "Trash is empty",
    emptyText: "Deleted notes land here first — nothing disappears by accident.",
    icon: Trash2,
  },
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
  const [counts, setCounts] = useState<Record<NoteView, number>>({
    all: 0,
    pinned: 0,
    archived: 0,
    trash: 0,
  });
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

  const fetchNotes = useCallback(
    async (nextView: NoteView, nextQuery: string, quiet = false) => {
      if (!quiet) setLoading(true);
      setLoadError(null);
      try {
        const params = new URLSearchParams({ view: nextView });
        if (nextQuery.trim()) params.set("q", nextQuery.trim());
        const response = await fetch(`/api/notes?${params.toString()}`, {
          cache: "no-store",
        });
        if (response.status === 401) {
          router.push("/login?next=/dashboard");
          return;
        }
        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.error ?? "Could not load your notes.");
        }
        setNotes(data.notes as NoteItem[]);
        if (data.counts) setCounts(data.counts);
      } catch (error) {
        setLoadError(
          error instanceof Error ? error.message : "Could not load your notes.",
        );
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    void fetchNotes(view, debouncedQuery);
  }, [view, debouncedQuery, fetchNotes]);

  const patchNote = useCallback(
    async (id: string, data: PatchData): Promise<NoteItem | null> => {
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
    },
    [notify],
  );

  const refetchQuietly = useCallback(() => {
    void fetchNotes(view, debouncedQuery, true);
  }, [fetchNotes, view, debouncedQuery]);

  async function handleTogglePin(note: NoteItem) {
    const updated = await patchNote(note.id, { pinned: !note.pinned });
    if (updated) {
      notify(updated.pinned ? "Note pinned" : "Note unpinned");
      refetchQuietly();
    }
  }

  async function handleToggleArchive(note: NoteItem) {
    const updated = await patchNote(note.id, { archived: !note.archived });
    if (updated) {
      notify(updated.archived ? "Note archived" : "Note unarchived");
      if (openNote?.id === note.id) setOpenNote(null);
      refetchQuietly();
    }
  }

  async function handleTrash(note: NoteItem) {
    const updated = await patchNote(note.id, { trashed: true });
    if (updated) {
      notify("Moved to Trash");
      if (openNote?.id === note.id) setOpenNote(null);
      refetchQuietly();
    }
  }

  async function handleRestore(note: NoteItem) {
    const updated = await patchNote(note.id, { trashed: false });
    if (updated) {
      notify("Note restored");
      refetchQuietly();
    }
  }

  async function confirmPermanentDelete() {
    if (!confirmDelete) return;
    const target = confirmDelete;
    try {
      const response = await fetch(`/api/notes/${target.id}?permanent=1`, {
        method: "DELETE",
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        notify(payload?.error ?? "Could not delete the note permanently.");
        return;
      }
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
      const response = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.note) {
        notify(payload?.error ?? "Could not create a note. Please try again.");
        return;
      }
      const created = payload.note as NoteItem;
      setOpenNote(created);
      if (view !== "all" || debouncedQuery) {
        setView("all");
        setQuery("");
        setDebouncedQuery("");
        void fetchNotes("all", "");
      } else {
        setNotes((prev) => [created, ...prev.filter((n) => n.id !== created.id)]);
        setCounts((prev) => ({ ...prev, all: prev.all + 1 }));
      }
    } catch {
      notify("Network error. Please check your connection and try again.");
    } finally {
      setCreating(false);
    }
  }

  function handleSelectView(nextView: NoteView) {
    setView(nextView);
    setQuery("");
    setDebouncedQuery("");
    setSidebarOpen(false);
  }

  async function handleSignOut() {
    await signOut().catch(() => undefined);
    router.push("/login");
    router.refresh();
  }

  const meta = VIEW_META[view];
  const firstName = currentUser.name.trim().split(/\s+/)[0] || "there";
  const showingSearch = debouncedQuery.trim().length > 0;

  const sidebar = (
    <Sidebar
      user={currentUser}
      view={view}
      counts={counts}
      onSelectView={handleSelectView}
      onOpenSettings={() => {
        setSettingsOpen(true);
        setSidebarOpen(false);
      }}
      onSignOut={() => void handleSignOut()}
    />
  );

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[92rem]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 p-4 lg:block">
        <div className="glass flex h-full flex-col rounded-[2rem] p-4">
          <div className="mb-5 flex items-center gap-2.5 px-1">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet2-600 text-white shadow-glow">
              <Cloud className="size-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              Cloud<span className="text-gradient">Notes</span>
            </span>
          </div>
          {sidebar}
        </div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {sidebarOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 cursor-default bg-slate-950/45 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="glass-strong absolute left-0 top-0 flex h-dvh w-[19rem] max-w-[88vw] flex-col overflow-y-auto p-4"
            >
              <div className="mb-5 flex items-center gap-2.5 px-1">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet2-600 text-white shadow-glow">
                  <Cloud className="size-5" aria-hidden="true" />
                </span>
                <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                  Cloud<span className="text-gradient">Notes</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close menu"
                  className="neu-btn ml-auto inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-slate-600 dark:text-slate-200"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              </div>
              {sidebar}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Main column */}
      <main className="min-w-0 flex-1 px-4 pb-28 pt-4 sm:px-6 lg:pb-10 lg:pt-6">
        <header className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="neu-btn inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-700 dark:text-slate-200 lg:hidden"
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>

          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search notes…"
              aria-label="Search notes by title or content"
              className="rounded-full pl-11 pr-11"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute inset-y-0 right-0 inline-flex w-11 cursor-pointer items-center justify-center rounded-r-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <ThemeToggle className="shrink-0" />

          <Button
            type="button"
            onClick={() => void handleCreateNote()}
            disabled={creating}
            className="hidden shrink-0 sm:inline-flex"
          >
            {creating ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Plus aria-hidden="true" />
            )}
            New note
          </Button>
        </header>

        <section className="mt-7 animate-fade-up">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-3xl">
            {view === "all" && !showingSearch
              ? `Welcome back, ${firstName}`
              : showingSearch
                ? `Results for “${debouncedQuery.trim()}”`
                : meta.title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400 sm:text-base">
            {showingSearch
              ? `${notes.length} matching note${notes.length === 1 ? "" : "s"} in ${meta.title.toLowerCase()}.`
              : meta.description}
          </p>
        </section>

        <section aria-label={`${meta.title} notes`} className="mt-6">
          {loadError ? (
            <div className="glass rounded-3xl p-8 text-center" role="alert">
              <AlertCircle
                className="mx-auto mb-3 size-8 text-red-500"
                aria-hidden="true"
              />
              <h2 className="font-semibold text-slate-900 dark:text-white">
                Couldn&apos;t load your notes
              </h2>
              <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
                {loadError}
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-4"
                onClick={() => void fetchNotes(view, debouncedQuery)}
              >
                Try again
              </Button>
            </div>
          ) : loading && notes.length === 0 ? (
            <div
              className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
              aria-label="Loading notes"
            >
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-44 rounded-3xl" />
              ))}
            </div>
          ) : notes.length === 0 ? (
            <div className="glass animate-fade-up rounded-3xl px-6 py-14 text-center">
              <div className="neu-btn mx-auto mb-4 flex size-16 items-center justify-center rounded-full text-brand-700 dark:text-brand-200">
                <meta.icon className="size-7" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {showingSearch ? "No matching notes" : meta.emptyTitle}
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                {showingSearch
                  ? "Try a different search term — titles and content are both searched."
                  : meta.emptyText}
              </p>
              <div className="mt-5 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
                {showingSearch ? (
                  <Button type="button" variant="secondary" onClick={() => setQuery("")}>
                    Clear search
                  </Button>
                ) : view === "all" || view === "pinned" ? (
                  <Button type="button" onClick={() => void handleCreateNote()} disabled={creating}>
                    {creating ? (
                      <Loader2 className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Plus aria-hidden="true" />
                    )}
                    Create a note
                  </Button>
                ) : (
                  <Button type="button" variant="secondary" onClick={() => handleSelectView("all")}>
                    Go to All Notes
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <motion.div layout className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence>
                {notes.map((note) => (
                  <NoteCard
                    key={note.id}
                    note={note}
                    view={view}
                    onOpen={setOpenNote}
                    onTogglePin={(n) => void handleTogglePin(n)}
                    onToggleArchive={(n) => void handleToggleArchive(n)}
                    onTrash={(n) => void handleTrash(n)}
                    onRestore={(n) => void handleRestore(n)}
                    onDeletePermanently={setConfirmDelete}
                  />
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>
      </main>

      {/* Mobile create FAB */}
      <Button
        type="button"
        onClick={() => void handleCreateNote()}
        disabled={creating}
        aria-label="Create new note"
        className="fixed right-5 z-30 size-14 rounded-full p-0 shadow-glow lg:hidden [bottom:calc(1.25rem+env(safe-area-inset-bottom))]"
      >
        {creating ? (
          <Loader2 className="size-6 animate-spin" aria-hidden="true" />
        ) : (
          <Plus className="size-6" aria-hidden="true" />
        )}
      </Button>

      {/* Editor */}
      <AnimatePresence>
        {openNote ? (
          <NoteEditor
            key={openNote.id}
            note={openNote}
            onClose={() => setOpenNote(null)}
            onSaveFields={(id, fields) => patchNote(id, fields)}
            onPatch={(id, data) => patchNote(id, data)}
            onDeletePermanently={setConfirmDelete}
            notify={notify}
          />
        ) : null}
      </AnimatePresence>

      {/* Settings */}
      <AnimatePresence>
        {settingsOpen ? (
          <SettingsPanel
            user={currentUser}
            onClose={() => setSettingsOpen(false)}
            onUserUpdated={(name) =>
              setCurrentUser((prev) => ({ ...prev, name }))
            }
            onSignOut={() => void handleSignOut()}
            notify={notify}
          />
        ) : null}
      </AnimatePresence>

      {/* Permanent-delete confirmation */}
      <AnimatePresence>
        {confirmDelete ? (
          <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
            aria-describedby="confirm-delete-desc"
          >
            <motion.button
              type="button"
              aria-label="Cancel deletion"
              className="absolute inset-0 cursor-default bg-slate-950/50 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDelete(null)}
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="glass-strong relative w-full max-w-md rounded-[2rem] p-6 text-center sm:p-8"
            >
              <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-red-500/15 text-red-600 dark:text-red-300">
                <TriangleAlert className="size-7" aria-hidden="true" />
              </div>
              <h2
                id="confirm-delete-title"
                className="text-lg font-bold text-slate-900 dark:text-white"
              >
                Delete permanently?
              </h2>
              <p id="confirm-delete-desc" className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                “{confirmDelete.title || "Untitled note"}” will be erased from the
                database for good. This cannot be undone.
              </p>
              <div className="mt-6 flex gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setConfirmDelete(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  className="flex-1"
                  onClick={() => void confirmPermanentDelete()}
                >
                  <Trash2 aria-hidden="true" /> Delete forever
                </Button>
              </div>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Toast */}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex justify-center px-4 lg:bottom-6">
        <AnimatePresence>
          {toast ? (
            <motion.p
              key={toast}
              role="status"
              aria-live="polite"
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 16, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="glass-strong inline-flex max-w-full items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100"
            >
              <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
              <span className="truncate">{toast}</span>
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
