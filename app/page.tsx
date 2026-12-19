import { redirect } from "next/navigation";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  Cloud,
  Lock,
  Monitor,
  Pin,
  RefreshCw,
  Search,
  Smartphone,
} from "lucide-react";
import { AdSlot } from "@/components/ads/ad-slot";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { getSessionUser } from "@/lib/session";

const features = [
  {
    icon: RefreshCw,
    title: "Syncs across devices",
    text: "Notes live in PostgreSQL on the server — create on your phone, read on your laptop.",
  },
  {
    icon: Search,
    title: "Instant search",
    text: "Find any note by title or content, even across hundreds of notes.",
  },
  {
    icon: Pin,
    title: "Pin & archive",
    text: "Pin what matters, archive what doesn't, and send mistakes to Trash with restore.",
  },
  {
    icon: Lock,
    title: "Private by account",
    text: "Secure email/password auth. Every query is scoped to your account only.",
  },
];

const steps = [
  {
    icon: Smartphone,
    title: "1. Register on any device",
    text: "Create an account with your name, email and password.",
  },
  {
    icon: Cloud,
    title: "2. Write anywhere",
    text: "Notes autosave to the cloud database while you type.",
  },
  {
    icon: Monitor,
    title: "3. Pick up anywhere",
    text: "Sign in on another device and everything is right there.",
  },
];

export default async function HomePage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <main className="relative mx-auto w-full max-w-6xl px-4 pb-16 pt-5 sm:px-6">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Cloud Notes home">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet2-600 text-white shadow-glow">
            <Cloud className="size-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
            Cloud<span className="text-gradient">Notes</span>
          </span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <Button asChild variant="secondary" className="hidden sm:inline-flex">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/register">Get started</Link>
          </Button>
        </div>
      </header>

      <section className="animate-fade-up pb-14 pt-14 text-center sm:pt-20">
        <p className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-white/60 bg-white/60 px-4 py-1.5 text-sm font-medium text-slate-600 shadow-soft backdrop-blur dark:border-white/10 dark:bg-white/[0.07] dark:text-slate-300">
          <RefreshCw className="size-3.5 text-brand-600 dark:text-brand-300" aria-hidden="true" />
          Your notes, synced to the cloud
        </p>
        <h1 className="mx-auto max-w-3xl text-balance text-4xl font-extrabold leading-tight tracking-tight text-slate-950 dark:text-white sm:text-6xl">
          Write once. <span className="text-gradient">Find it everywhere.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-balance text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
          A fast, private notes app backed by PostgreSQL. Register on one device,
          jot down ideas on another — everything stays in sync, automatically.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/register">
              Create free account <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="secondary" className="w-full sm:w-auto">
            <Link href="/login">Sign in to your notes</Link>
          </Button>
        </div>
      </section>

      <section aria-label="Features" className="grid gap-4 pb-14 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((feature) => (
          <article
            key={feature.title}
            className="glass animate-fade-up rounded-3xl p-5 transition-transform duration-200 hover:-translate-y-1"
          >
            <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500/15 to-violet2-500/15 text-brand-700 dark:text-brand-200">
              <feature.icon className="size-5" aria-hidden="true" />
            </div>
            <h2 className="font-semibold text-slate-900 dark:text-white">{feature.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              {feature.text}
            </p>
          </article>
        ))}
      </section>

      <div className="pb-14">
        <AdSlot />
      </div>

      <section aria-label="How it works" className="glass-strong rounded-[2rem] p-6 sm:p-9">
        <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          How cross-device sync works
        </h2>
        <div className="mt-7 grid gap-6 sm:grid-cols-3">
          {steps.map((step) => (
            <div key={step.title} className="text-center">
              <div className="neu-btn mx-auto mb-3 flex size-14 items-center justify-center rounded-full text-brand-700 dark:text-brand-200">
                <step.icon className="size-6" aria-hidden="true" />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                {step.text}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-7 flex items-center justify-center gap-2 text-center text-sm text-slate-400 dark:text-slate-500">
          <Archive className="size-4" aria-hidden="true" />
          Autosave, search, pinning, archive and trash — all included, no paid services.
        </p>
      </section>

      <footer className="pt-10 text-center text-sm text-slate-400 dark:text-slate-500">
        <nav aria-label="Footer" className="mb-2 flex items-center justify-center gap-x-5 gap-y-1">
          <Link href="/about" className="font-medium hover:text-slate-600 hover:underline dark:hover:text-slate-200">
            About
          </Link>
          <Link href="/faq" className="font-medium hover:text-slate-600 hover:underline dark:hover:text-slate-200">
            FAQ
          </Link>
          <Link href="/privacy" className="font-medium hover:text-slate-600 hover:underline dark:hover:text-slate-200">
            Privacy Policy
          </Link>
          <Link href="/guides" className="font-medium hover:text-slate-600 hover:underline dark:hover:text-slate-200">
            Guides
          </Link>
          <Link href="/contact" className="font-medium hover:text-slate-600 hover:underline dark:hover:text-slate-200">
            Contact
          </Link>
        </nav>
        Cloud Notes · Next.js · PostgreSQL · open-source stack
      </footer>
    </main>
  );
}
