import type { Metadata } from "next";
import Link from "next/link";
import { Cloud } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy — Cloud Notes",
  description: "How Cloud Notes collects, uses and protects your account and notes data.",
};

const sections = [
  {
    heading: "What we collect",
    body: [
      "Account information: your name and email address when you register, and a securely hashed version of your password (we never store your plain-text password).",
      "Your notes: titles and content you create, plus pin/archive/trash status and creation and update timestamps. Notes are stored in our PostgreSQL database, linked to your account only.",
      "Technical data: session cookies (to keep you signed in), IP address and browser user-agent recorded with your session, and standard server logs.",
    ],
  },
  {
    heading: "How we use it",
    body: [
      "To provide the service: authentication, saving and syncing your notes across your devices, and showing only your own notes to you.",
      "To keep the service secure: session management, abuse prevention, and troubleshooting.",
      "We do not sell your notes or personal data, and we do not show your notes to other users. Every database query is scoped to your account.",
    ],
  },
  {
    heading: "Cookies and advertising",
    body: [
      "We use a strictly necessary session cookie to keep you signed in.",
      "This website may display advertising served by Google AdSense. Google and its partners may use cookies (including the DoubleClick cookie) to serve ads based on your visits to this and other websites. You can learn how Google uses information from sites or apps that use its services, and opt out of personalized advertising, at policies.google.com/technologies/ads.",
      "You can also clear or block cookies in your browser settings at any time; blocking the session cookie will prevent sign-in.",
    ],
  },
  {
    heading: "Your control",
    body: [
      "You can edit or permanently delete any note at any time from the app (notes moved to Trash can be restored or deleted permanently).",
      "You can change your password and update your name in Settings, and sign out from any device.",
      "For any privacy question or data-removal request, contact the site owner through the email address associated with your account or via this website.",
    ],
  },
  {
    heading: "Changes to this policy",
    body: [
      "We may update this policy as the service evolves. Material changes will be reflected on this page with a revised date. Continued use of Cloud Notes after changes means you accept the updated policy.",
    ],
  },
];

export default function PrivacyPage() {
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
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Last updated: December 2026
        </p>
        <p className="mt-4 leading-relaxed text-slate-600 dark:text-slate-300">
          Cloud Notes is a cloud-based note-taking application. This policy explains
          what information we collect when you use the service, why, and the choices
          you have. In short: your notes belong to you, are stored against your
          account only, and are never sold.
        </p>

        {sections.map((section) => (
          <section key={section.heading} className="mt-7">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {section.heading}
            </h2>
            <ul className="mt-2 list-disc space-y-2 pl-5 leading-relaxed text-slate-600 dark:text-slate-300">
              {section.body.map((paragraph) => (
                <li key={paragraph.slice(0, 32)}>{paragraph}</li>
              ))}
            </ul>
          </section>
        ))}

        <p className="mt-8 border-t border-slate-900/5 pt-5 text-sm text-slate-500 dark:border-white/10 dark:text-slate-400">
          See also our <Link href="/about" className="font-medium text-brand-700 hover:underline dark:text-brand-300">About</Link> and{" "}
          <Link href="/faq" className="font-medium text-brand-700 hover:underline dark:text-brand-300">FAQ</Link> pages.
        </p>
      </article>
    </main>
  );
}
