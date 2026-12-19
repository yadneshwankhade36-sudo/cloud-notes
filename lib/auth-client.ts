/**
 * Compatibility shim: the app now uses Supabase Auth.
 * Prefer importing from "@/lib/supabase/client" in new code.
 */
import { createClient } from "@/lib/supabase/client";

export function getSupabaseBrowserClient() {
  return createClient();
}
