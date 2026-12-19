import type { Metadata } from "next";
import Link from "next/link";
import {
  Archive,
  Cloud,
  Lock,
  Pin,
  RefreshCw,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About — Cloud Notes",
  description: "What Cloud Notes is, how cross-device sync works, and the technology behind it.",
};

const features = [
  {
    icon: RefreshCw,
    title: "Cross-device sync",
    text: "Register once, then sign in on any device. Your notes are read from the server database every time, so the latest version is always in front of you.",
  },
  {
    icon: Search,
    title: "Fast search",
    text: "Search across note titles and content instantly — handy even when you have hundreds of notes.",
  },
  {
    icon: Pin,
    title: "Pin, archive, trash",
    text: "Pin important notes to the top, archive finished ones out of the way, and rely on Trash with restore before anything is permanently deleted.",
  },
  {
    icon: Lock,
    title: "Private by account",
    text: "Email-and-password accounts with hashed passwords and server-side sessions. Every query is restricted to your own user ID; other users can never see your notes.",
  },
];

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-6 sm:px-6">
      <header className="mb-8 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Cloud Notes home">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet2-600 text-white shadow-glow">
            <Cloud className="size-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Cloud<span className="text-gradient">Notes</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Button asChild variant="secondary" size="sm" className="hidden sm:inline-flex">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/register">Get started</Link>
          </Button>
        </div>
      </header>

      <article className="animate-fade-up">
        <h1 className="text-balance text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
          About Cloud Notes
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
          Cloud Notes is a free, cloud-based note-taking app built for people who
          jump between devices. Jot an idea on your phone, flesh it out on a laptop,
          check it on a tablet — because notes live on the server (never only in one
          browser), the latest version is always waiting for you after sign-in.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {features.map((feature) => (
            <section key={feature.title} className="glass rounded-3xl p-5">
              <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/15 to-violet2-500/15 text-brand-700 dark:text-brand-200">
                <feature.icon className="size-5" aria-hidden="true" />
              </div>
              <h2 className="font-semibold text-slate-900 dark:text-white">{feature.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                {feature.text}
              </p>
            </section>
          ))}
        </div>

        <section className="glass-strong mt-8 rounded-[2rem] p-6 sm:p-8" aria-label="How it works">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">How sync works</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed text-slate-600 dark:text-slate-300">
            <li>When you save, the app sends your note to the server over an authenticated request.</li>
            <li>The server verifies your session and stores the note in PostgreSQL under your user ID.</li>
            <li>On any device, signing in and loading the dashboard reads your notes back from the server — no device-local database is involved.</li>
            <li>While editing, autosave (with a manual Save option) keeps the server copy current, with visible Saving/Saved indicators.</li>
          </ol>
          <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            <Archive className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Built with open-source technology: Next.js, React, TypeScript, Tailwind CSS,
            PostgreSQL, Drizzle ORM and Better Auth. Read our{" "}
            <Link href="/privacy" className="font-medium text-brand-700 hover:underline dark:text-brand-300">Privacy Policy</Link>{" "}
            or the <Link href="/faq" className="font-medium text-brand-700 hover:underline dark:text-brand-300">FAQ</Link> for more
            detail.
          </p>
        </section>
      </article>
    </main>
  );
}
