import { headers } from "next/headers";
import { auth } from "./auth";

/** Server-side session check. Returns the user or null. Never cache this. */
export async function getSessionUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session?.user ?? null;
}
