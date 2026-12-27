/**
 * Supabase adapter (Google OAuth + Postgres + Storage).
 * Mock-mode ready today. Drop your keys into `.env.local` and swap the
 * stub calls below with `@supabase/supabase-js` when you connect live infra.
 */

import type { UserSession } from "./types";

export const isSupabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export async function signInWithGoogleMock(): Promise<UserSession> {
  await new Promise((r) => setTimeout(r, 450));
  return {
    name: "Archive Member",
    email: "member@tarqroom.in",
    provider: "google",
    signedInAt: new Date().toISOString(),
  };
}
