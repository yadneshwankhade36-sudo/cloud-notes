import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getSessionUser } from "@/lib/session";

function safeNextPath(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value && value.startsWith("/") && !value.startsWith("//")) return value;
  return "/dashboard";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  // Already signed in (e.g. browser Back after login)? Go to the dashboard
  // instead of showing the sign-in form again.
  const user = await getSessionUser();
  if (user) {
    const params = await searchParams;
    redirect(safeNextPath(params.next));
  }
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to see your notes on any device."
      footer={
        <>
          New to Cloud Notes?{" "}
          <Link
            href="/register"
            className="font-semibold text-brand-700 hover:underline dark:text-brand-300"
          >
            Create an account
          </Link>
        </>
      }
    >
      <Suspense
        fallback={
          <div className="space-y-3" aria-label="Loading sign-in form">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
