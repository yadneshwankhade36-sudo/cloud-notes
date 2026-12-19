import type { Metadata } from "next";
import Link from "next/link";
import { Cloud, Lock } from "lucide-react";

export const metadata: Metadata = {
  title: "How cloud sync actually works — Cloud Notes Guides",
  description: "Where your notes live, why they appear on every device, and what happens when you edit offline.",
};

export default function HowSyncWorksPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-6">
      <header className="mb-8 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Cloud Notes home">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet2-600 text-white shadow-glow">
            <Cloud className="size-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Cloud<span className="text-gradient">Notes</span>
          </span>
        </Link>
        <Link
          href="/guides"
          className="text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300"
        >
          All guides
        </Link>
      </header>

      <article className="glass-strong animate-fade-up rounded-[2rem] p-6 sm:p-9">
        <h1 className="text-balance text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
          How cloud sync actually works
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          From the Cloud Notes team · 4 min read
        </p>

        <div className="mt-5 space-y-4 leading-relaxed text-slate-600 dark:text-slate-300">
          <p>
            Most note apps feel like magic: write something on your phone, open your
            laptop, and there it is. Underneath, there are only three moving parts —
            your device, a server, and a database. Cloud Notes uses exactly the same
            pattern, and once you see it, "sync" stops being mysterious.
          </p>

          <h2 className="pt-2 text-xl font-bold text-slate-900 dark:text-white">Your notes live on the server, not in your browser</h2>
          <p>
            When you save a note in Cloud Notes, the app sends it to the server over
            your signed-in session. The server stores it in a PostgreSQL database,
            tagged with your user ID, along with its creation and update timestamps,
            pinned and archived flags. Your browser only holds a temporary editing
            copy — close the tab and nothing important is lost, because the saved
            version is already on the server.
          </p>

          <h2 className="pt-2 text-xl font-bold text-slate-900 dark:text-white">Every device reads the same truth</h2>
          <p>
            When you open Cloud Notes on a second device and sign in with the same
            account, the dashboard asks the server for your notes. Because the server
            is the single source of truth, both devices show exactly the same list —
            no cables, no export buttons, no "which copy is newest?" guessing. The
            most recent save always wins, and the <em>Updated</em> time on each card
            tells you when that was.
          </p>

          <h2 className="pt-2 text-xl font-bold text-slate-900 dark:text-white">Why editing feels instant anyway</h2>
          <p>
            While you type, Cloud Notes autosaves after a short pause and shows a
            Saving / Saved indicator, so you rarely need to think about saving at
            all. If the connection drops mid-edit, the editor keeps your text, shows
            a clear save-failed state, and lets you retry manually — your words are
            never silently discarded in the moment.
          </p>

          <h2 className="pt-2 text-xl font-bold text-slate-900 dark:text-white">Privacy is enforced where it matters</h2>
          <p>
            Sync only works safely if the server can prove who is asking. Every
            request is authenticated, and every database query is restricted to the
            signed-in user's ID. That means a second device with your login sees your
            notes instantly — and a stranger's device sees nothing at all.
          </p>

          <p className="flex items-start gap-2 rounded-2xl border border-brand-300/50 bg-brand-500/10 px-4 py-3 text-sm leading-relaxed text-slate-700 dark:border-brand-400/20 dark:text-slate-200">
            <Lock className="mt-0.5 size-4 shrink-0 text-brand-700 dark:text-brand-200" aria-hidden="true" />
            <span>
              New to Cloud Notes?{" "}
              <Link href="/register" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
                Create a free account
              </Link>{" "}
              and try the sync yourself with two browsers.
            </span>
          </p>
        </div>
      </article>
    </main>
  );
}
