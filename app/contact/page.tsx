import type { Metadata } from "next";
import Link from "next/link";
import { Cloud } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";

export const metadata: Metadata = {
  title: "Contact — Cloud Notes",
  description: "Get in touch with the Cloud Notes team with questions, feedback or support requests.",
};

export default function ContactPage() {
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
          Contact us
        </h1>
        <p className="mt-3 leading-relaxed text-slate-600 dark:text-slate-300">
          Questions about your account, feedback, bug reports or anything else —
          send us a message below and we will reply to the email address you
          provide. For password problems, the faster route is usually{" "}
          <Link href="/forgot-password" className="font-medium text-brand-700 hover:underline dark:text-brand-300">
            Forgot password
          </Link>{" "}
          on the sign-in page.
        </p>
        <ContactForm />
      </article>
    </main>
  );
}
