"use client";

import { Archive, FileText, LogOut, Pin, Settings, Trash2 } from "lucide-react";
import type { NoteView } from "@/lib/notes";
import { cn } from "@/lib/utils";

export interface SidebarUser {
  name: string;
  email: string;
  image?: string | null;
}

interface SidebarProps {
  user: SidebarUser;
  view: NoteView;
  counts: Record<NoteView, number>;
  onSelectView: (view: NoteView) => void;
  onOpenSettings: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{
  id: NoteView;
  label: string;
  icon: typeof FileText;
}> = [
  { id: "all", label: "All Notes", icon: FileText },
  { id: "pinned", label: "Pinned", icon: Pin },
  { id: "archived", label: "Archived", icon: Archive },
  { id: "trash", label: "Trash", icon: Trash2 },
];

export function Sidebar({
  user,
  view,
  counts,
  onSelectView,
  onOpenSettings,
  onSignOut,
}: SidebarProps) {
  const initial = user.name.trim().charAt(0).toUpperCase() || "U";

  return (
    <div className="flex h-full flex-col">
      <nav aria-label="Notes views" className="space-y-2">
        {NAV_ITEMS.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl px-4 text-left text-sm font-semibold transition-all duration-200",
                active
                  ? "bg-gradient-to-r from-brand-600 to-violet2-600 text-white shadow-glow"
                  : "text-slate-600 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white",
              )}
            >
              <item.icon className="size-5 shrink-0" aria-hidden="true" />
              <span className="flex-1">{item.label}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-bold tabular-nums",
                  active
                    ? "bg-white/25 text-white"
                    : "bg-slate-900/5 text-slate-500 dark:bg-white/10 dark:text-slate-300",
                )}
              >
                {counts[item.id]}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenSettings}
          className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-2xl px-4 text-left text-sm font-semibold text-slate-600 transition-all duration-200 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <Settings className="size-5 shrink-0" aria-hidden="true" />
          <span className="flex-1">Settings</span>
        </button>
      </nav>

      <div className="mt-auto border-t border-slate-900/5 pt-4 dark:border-white/10">
        <div className="flex items-center gap-3 px-1">
          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-violet2-600 text-base font-bold text-white shadow-glow"
          >
            {initial}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
              {user.name}
            </span>
            <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
              {user.email}
            </span>
          </span>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-3 flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-2xl px-4 text-left text-sm font-semibold text-slate-600 transition hover:bg-red-500/10 hover:text-red-700 dark:text-slate-300 dark:hover:text-red-300"
        >
          <LogOut className="size-5 shrink-0" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );
}
