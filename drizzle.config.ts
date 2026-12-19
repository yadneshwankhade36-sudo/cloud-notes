import { readFileSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

function databaseUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  // drizzle-kit only auto-loads .env; Next.js uses .env.local — support both.
  for (const file of [".env.local", ".env"]) {
    try {
      const match = readFileSync(file, "utf8").match(
        /^DATABASE_URL="?([^"\n]+)"?/m,
      );
      if (match) return match[1];
    } catch {
      // try the next file
    }
  }
  throw new Error(
    "DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.",
  );
}

export default defineConfig({
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl(),
  },
});
