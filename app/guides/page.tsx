import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Cloud, Lightbulb, RefreshCw } from "lucide-react";

export const metadata: Metadata = {
  title: "Guides — Cloud Notes",
  description: "Practical guides from the Cloud Notes team: how cloud sync works and how to take better notes.",
};

const guides = [
  {
    href: "/guides/how-cloud-sync-works",
    icon: RefreshCw,
    title: "How cloud sync actually works",
    text: "Where your notes live, why they appear on every device, and what happens when you edit offline. A plain-English tour of the journey from keystroke to database.",
  },
  {
    href: "/guides/note-taking-tips",
    icon: Lightbulb,
    title: "7 note-taking habits that actually stick",
    text: "Titles that help future-you, pinning vs archiving, weekly reviews and more — small habits that turn a pile of notes into a trusted second brain.",
  },
];

export default function GuidesPage() {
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
        <Link
          href="/login"
          className="text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300"
        >
          Sign in
        </Link>
      </header>

      <h1 className="animate-fade-up text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
        Guides
      </h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-slate-600 dark:text-slate-300">
        Short, practical articles from the Cloud Notes team — how the product works
        under the hood, and how to get more out of your notes.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {guides.map((guide) => (
          <Link
            key={guide.href}
            href={guide.href}
            className="glass group animate-fade-up rounded-3xl p-6 transition-transform duration-200 hover:-translate-y-1"
          >
            <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/15 to-violet2-500/15 text-brand-700 dark:text-brand-200">
              <guide.icon className="size-5" aria-hidden="true" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{guide.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {guide.text}
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 dark:text-brand-300">
              Read guide
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
