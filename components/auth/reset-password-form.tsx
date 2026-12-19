"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "./password-input";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      setError("This reset link is missing its token. Please request a new link.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError(null);
    setSubmitting(true);
    const { error: authError } = await authClient.resetPassword({
      newPassword: password,
      token,
    });
    setSubmitting(false);

    if (authError) {
      setError(
        authError.message ||
          "This reset link is invalid or has expired. Please request a new one.",
      );
      return;
    }
    router.push("/login?reset=1");
    router.refresh();
  }

  if (!token && !error) {
    return (
      <div className="space-y-4">
        <p
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-red-300/60 bg-red-500/10 px-4 py-3 text-sm text-red-800 dark:border-red-400/20 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          This page needs a reset link. Open the link from your email (or the server
          console in local development).
        </p>
        <a
          href="/forgot-password"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-gradient-to-r from-brand-600 to-violet2-600 px-5 text-sm font-semibold text-white shadow-glow"
        >
          Request a new reset link
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-red-300/60 bg-red-500/10 px-4 py-3 text-sm text-red-800 dark:border-red-400/20 dark:text-red-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="password">New password</Label>
        <PasswordInput
          id="password"
          name="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="confirmPassword">Confirm new password</Label>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Repeat your new password"
          toggleLabel="Show confirm password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={submitting || !token}>
        {submitting ? (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" /> Resetting…
          </>
        ) : (
          "Reset password"
        )}
      </Button>
    </form>
  );
}
