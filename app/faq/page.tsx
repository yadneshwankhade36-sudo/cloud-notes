import type { Metadata } from "next";
import Link from "next/link";
import { Cloud } from "lucide-react";

export const metadata: Metadata = {
  title: "FAQ — Cloud Notes",
  description: "Frequently asked questions about accounts, sync, offline use and privacy in Cloud Notes.",
};

const faqs = [
  {
    q: "Is Cloud Notes free?",
    a: "Yes. You can register, create unlimited-style personal notes, search, pin, archive and sync across devices without paying. The service is supported by unobtrusive advertising on the home page.",
  },
  {
    q: "How do my notes appear on another device?",
    a: "Notes are saved to the server database under your account, not to your browser. Open Cloud Notes on any device, sign in with the same email and password, and your notes load from the server — identical on every device.",
  },
  {
    q: "Can other users see my notes?",
    a: "No. Every request is checked against your signed-in session and every database query is restricted to your user ID. Another account sees an empty list, and direct access attempts to someone else's note return 'not found'.",
  },
  {
    q: "Does Cloud Notes work offline?",
    a: "The web app needs an internet connection to sign in and save, because notes live on the server. If you lose connection while editing, your text stays in the open editor and the app shows a save error instead of silently discarding it — reconnect and tap Save now to store it.",
  },
  {
    q: "What happens when I delete a note?",
    a: "Deleting moves a note to Trash, where it can be restored. Permanent deletion from Trash erases it from the database and cannot be undone — the app always asks for confirmation first.",
  },
  {
    q: "How is my password stored?",
    a: "Passwords are hashed on the server (Better Auth) and never stored or transmitted in plain text. Sessions use secure, httpOnly cookies that are re-validated against the database.",
  },
  {
    q: "Why do I see ads?",
    a: "Cloud Notes is free to use. A single advertising slot on the home page, served by Google AdSense, helps cover running costs. Ads never appear inside your notes or dashboard.",
  },
  {
    q: "How do I reset my password?",
    a: "Use 'Forgot password?' on the sign-in page to generate a reset link for your account email, then choose a new password from that link.",
  },
];

export default function FaqPage() {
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
          href="/login"
          className="text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300"
        >
          Sign in
        </Link>
      </header>

      <article className="glass-strong animate-fade-up rounded-[2rem] p-6 sm:p-9">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
          Frequently asked questions
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Answers about accounts, sync, privacy and ads.
        </p>

        <div className="mt-6 divide-y divide-slate-900/5 dark:divide-white/10">
          {faqs.map((item) => (
            <section key={item.q} className="py-5">
              <h2 className="font-semibold text-slate-900 dark:text-white">{item.q}</h2>
              <p className="mt-1.5 leading-relaxed text-slate-600 dark:text-slate-300">{item.a}</p>
            </section>
          ))}
        </div>

        <p className="mt-4 border-t border-slate-900/5 pt-5 text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
          More detail in our{" "}
          <Link href="/privacy" className="font-medium text-brand-700 hover:underline dark:text-brand-300">Privacy Policy</Link>{" "}
          and <Link href="/about" className="font-medium text-brand-700 hover:underline dark:text-brand-300">About</Link> pages.
        </p>
      </article>
    </main>
  );
}
