import { getUser } from "@/lib/supabase/server";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  image: string | null;
};

/** Server-side session check. Returns a normalized user or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const user = await getUser();
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const name =
    (typeof meta.full_name === "string" && meta.full_name) ||
    (typeof meta.name === "string" && meta.name) ||
    (user.email ? user.email.split("@")[0] : "User");
  return {
    id: user.id,
    email: user.email ?? "",
    name,
    image: typeof meta.avatar_url === "string" ? meta.avatar_url : null,
  };
}
