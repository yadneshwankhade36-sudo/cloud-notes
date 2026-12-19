import type { ReactNode } from "react";
import { Cloud } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <div className="glass-strong w-full max-w-md animate-fade-up rounded-[2rem] p-6 sm:p-9">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex size-14 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-500 to-violet2-600 text-white shadow-glow">
            <Cloud className="size-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>

        {children}

        {footer ? (
          <div className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            {footer}
          </div>
        ) : null}
      </div>
    </main>
  );
}
