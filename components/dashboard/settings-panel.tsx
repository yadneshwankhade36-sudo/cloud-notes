"use client";

import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { AlertCircle, Loader2, LogOut, Moon, Sun, X } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useTheme } from "@/components/theme-provider";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface SettingsPanelProps {
  user: { name: string; email: string };
  onClose: () => void;
  onUserUpdated: (name: string) => void;
  onSignOut: () => void;
  notify: (message: string) => void;
}

export function SettingsPanel({
  user,
  onClose,
  onUserUpdated,
  onSignOut,
  notify,
}: SettingsPanelProps) {
  const { theme, setTheme } = useTheme();

  const [name, setName] = useState(user.name);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [changingPassword, setChangingPassword] = useState(false);

  async function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setProfileError("Please enter your full name.");
      return;
    }
    setProfileError(null);
    setSavingProfile(true);
    const { error } = await authClient.updateUser({ name: name.trim() });
    setSavingProfile(false);
    if (error) {
      setProfileError(error.message || "Could not update your profile.");
      return;
    }
    onUserUpdated(name.trim());
    notify("Profile updated");
  }

  async function handlePasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    setPasswordError(null);
    setChangingPassword(true);
    const { error } = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: true,
    });
    setChangingPassword(false);
    if (error) {
      setPasswordError(
        error.status === 401
          ? "Current password is incorrect."
          : error.message || "Could not change your password.",
      );
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    notify("Password changed. Other sessions were signed out.");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <motion.button
        type="button"
        aria-label="Close settings"
        className="absolute inset-0 cursor-default bg-slate-950/45 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />

      <motion.div
        initial={{ y: 32, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 32, opacity: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="glass-strong scrollbar-thin relative max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] p-6 sm:rounded-[2rem]"
      >
        <div className="mb-6 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Settings
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Signed in as {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="neu-btn inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-600 dark:text-slate-200"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>

        {/* Profile */}
        <section aria-labelledby="settings-profile-heading" className="mb-8">
          <h3
            id="settings-profile-heading"
            className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500"
          >
            Profile
          </h3>
          <form onSubmit={handleProfileSave} noValidate className="space-y-4">
            {profileError ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-red-300/60 bg-red-500/10 px-4 py-3 text-sm text-red-800 dark:border-red-400/20 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {profileError}
              </p>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="settings-name">Full name</Label>
              <Input
                id="settings-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-email">Email address</Label>
              <Input
                id="settings-email"
                type="email"
                value={user.email}
                disabled
                aria-describedby="settings-email-helper"
              />
              <p id="settings-email-helper" className="text-xs text-slate-400">
                Your sign-in email can&apos;t be changed here.
              </p>
            </div>
            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden="true" /> Saving…
                </>
              ) : (
                "Save profile"
              )}
            </Button>
          </form>
        </section>

        {/* Password */}
        <section aria-labelledby="settings-password-heading" className="mb-8">
          <h3
            id="settings-password-heading"
            className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500"
          >
            Password
          </h3>
          <form onSubmit={handlePasswordChange} noValidate className="space-y-4">
            {passwordError ? (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-2xl border border-red-300/60 bg-red-500/10 px-4 py-3 text-sm text-red-800 dark:border-red-400/20 dark:text-red-200"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {passwordError}
              </p>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="settings-current-password">Current password</Label>
              <PasswordInput
                id="settings-current-password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                toggleLabel="Show current password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-new-password">New password</Label>
              <PasswordInput
                id="settings-new-password"
                autoComplete="new-password"
                placeholder="At least 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                toggleLabel="Show new password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-confirm-password">Confirm new password</Label>
              <PasswordInput
                id="settings-confirm-password"
                autoComplete="new-password"
                placeholder="Repeat your new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                toggleLabel="Show confirm new password"
              />
            </div>
            <Button type="submit" variant="secondary" disabled={changingPassword}>
              {changingPassword ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden="true" /> Changing…
                </>
              ) : (
                "Change password"
              )}
            </Button>
            <p className="text-xs text-slate-400">
              Changing your password signs out your other sessions.
            </p>
          </form>
        </section>

        {/* Appearance */}
        <section aria-labelledby="settings-appearance-heading" className="mb-8">
          <h3
            id="settings-appearance-heading"
            className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500"
          >
            Appearance
          </h3>
          <div className="flex gap-3" role="group" aria-label="Theme">
            <button
              type="button"
              onClick={() => setTheme("light")}
              aria-pressed={theme === "light"}
              className={cn(
                "flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl text-sm font-semibold transition",
                theme === "light"
                  ? "bg-gradient-to-r from-brand-600 to-violet2-600 text-white shadow-glow"
                  : "neu-btn text-slate-700 dark:text-slate-200",
              )}
            >
              <Sun className="size-4" aria-hidden="true" /> Light
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              aria-pressed={theme === "dark"}
              className={cn(
                "flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl text-sm font-semibold transition",
                theme === "dark"
                  ? "bg-gradient-to-r from-brand-600 to-violet2-600 text-white shadow-glow"
                  : "neu-btn text-slate-700 dark:text-slate-200",
              )}
            >
              <Moon className="size-4" aria-hidden="true" /> Dark
            </button>
          </div>
        </section>

        {/* Session */}
        <section aria-labelledby="settings-session-heading">
          <h3
            id="settings-session-heading"
            className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500"
          >
            Session
          </h3>
          <Button
            type="button"
            variant="secondary"
            onClick={onSignOut}
            className="w-full text-red-700 hover:bg-red-500/10 dark:text-red-300 sm:w-auto"
          >
            <LogOut aria-hidden="true" /> Sign out
          </Button>
        </section>
      </motion.div>
    </div>
  );
}
