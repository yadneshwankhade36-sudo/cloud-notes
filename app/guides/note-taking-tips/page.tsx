import type { Metadata } from "next";
import Link from "next/link";
import { Cloud, Lightbulb } from "lucide-react";

export const metadata: Metadata = {
  title: "7 note-taking habits that actually stick — Cloud Notes Guides",
  description: "Titles that help future-you, pinning vs archiving, weekly reviews and more — from the Cloud Notes team.",
};

const tips = [
  {
    title: "Title for future-you, not present-you",
    body: "In three weeks you will not remember what 'Ideas' meant. 'Gift ideas for Mom — June, under ₹2,000' takes five extra seconds to type and saves five minutes of head-scratching later. Cloud Notes shows your title on every card, so make it carry the essentials.",
  },
  {
    title: "Pin ruthlessly, archive kindly",
    body: "Pinned notes are your active shortlist — keep that list short enough to scan at a glance. Finished notes don't need deletion; archive them. Archived notes stay searchable, so you can find that old address or recipe without it cluttering your everyday view.",
  },
  {
    title: "One note, one topic",
    body: "A note titled 'Trip plan' that contains flights, hotels, packing lists and restaurant names becomes unfindable. Split topics into separate notes and link them by naming conventions (for example, prefix a series with the same word) — search will do the rest.",
  },
  {
    title: "Capture first, organise later",
    body: "The best system is the one you actually use at the moment an idea appears. Capture the thought in seconds — the editor is always one tap away — and spend organisation energy in a short weekly pass instead of interrupting every idea to file it perfectly.",
  },
  {
    title: "Date your notes by writing them",
    body: "Every Cloud Notes card shows its last-updated time, helping you trust what is fresh. For decisions and journals, adding the date into the title ('2026-12-19 · Decided: switch hosting') makes your archive read like a timeline.",
  },
  {
    title: "Use Trash as a safety net, not a filing cabinet",
    body: "Deleted notes land in Trash, where they can be restored — so don't hesitate to clear out noise. Once a week, empty the Trash of anything you're sure about. A tidy Trash means search results stay trustworthy.",
  },
  {
    title: "Review pinned notes every Monday",
    body: "Five minutes, same time each week: unpin what finished, pin what matters next, archive what is done. This tiny ritual is the difference between a graveyard of notes and a system that quietly runs your week.",
  },
];

export default function NoteTakingTipsPage() {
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
          7 note-taking habits that actually stick
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          From the Cloud Notes team · 5 min read
        </p>

        <div className="mt-5 space-y-7 leading-relaxed text-slate-600 dark:text-slate-300">
          {tips.map((tip, index) => (
            <section key={tip.title}>
              <h2 className="flex items-start gap-2.5 text-lg font-bold text-slate-900 dark:text-white">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-violet2-600 text-xs font-bold text-white">
                  {index + 1}
                </span>
                {tip.title}
              </h2>
              <p className="mt-2 pl-[2.125rem]">{tip.body}</p>
            </section>
          ))}

          <p className="flex items-start gap-2 rounded-2xl border border-brand-300/50 bg-brand-500/10 px-4 py-3 text-sm leading-relaxed text-slate-700 dark:border-brand-400/20 dark:text-slate-200">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-brand-700 dark:text-brand-200" aria-hidden="true" />
            <span>
              Put these into practice in two minutes —{" "}
              <Link href="/register" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
                create a free Cloud Notes account
              </Link>{" "}
              and start your first pinned note today.
            </span>
          </p>
        </div>
      </article>
    </main>
  );
}
