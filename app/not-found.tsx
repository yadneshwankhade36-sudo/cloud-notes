import Link from "next/link";
import { CloudOff } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="glass-strong w-full animate-fade-up rounded-[2rem] p-8 sm:p-10">
        <div className="neu-btn mx-auto mb-4 flex size-16 items-center justify-center rounded-full text-brand-700 dark:text-brand-200">
          <CloudOff className="size-7" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
          Page not found
        </h1>
        <p className="mt-2 leading-relaxed text-slate-500 dark:text-slate-400">
          The page you are looking for does not exist or may have moved.
        </p>
        <div className="mt-6 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
          <Button asChild>
            <Link href="/">Go to homepage</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/faq">Read the FAQ</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
