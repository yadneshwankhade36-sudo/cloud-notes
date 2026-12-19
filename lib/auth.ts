import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "./db";
import { accounts, sessions, users, verifications } from "./db/schema";
import { sendPasswordResetEmail } from "./mailer";

function trustedOrigins(): string[] {
  const origins = new Set<string>();
  const fromEnv = [
    process.env.BETTER_AUTH_URL,
    ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "").split(","),
  ];
  for (const origin of fromEnv) {
    const trimmed = origin?.trim();
    if (trimmed) origins.add(trimmed);
  }
  if (process.env.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
    origins.add("http://127.0.0.1:3000");
  }
  return [...origins];
}

export const auth = betterAuth({
  appName: "Cloud Notes",
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
    },
  }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: trustedOrigins(),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // Sends via SMTP when SMTP_HOST is configured; otherwise prints the
    // reset link to the server console (local development, see lib/mailer.ts).
    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail({ email: user.email, url });
    },
    onPasswordReset: async ({ user }) => {
      console.log(`[Cloud Notes] Password was reset for ${user.email}`);
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh session once per day
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
});
