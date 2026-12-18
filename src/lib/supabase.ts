import type { SupabaseClient } from '@supabase/supabase-js'

/** True when this build was configured with a Supabase project. Without it the app is fully usable offline/local-only. */
export const cloudEnabled = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY)

let client: Promise<SupabaseClient> | null = null
/** Loads the Supabase SDK on demand, so builds without cloud sync never download it. */
export function getSupabase(): Promise<SupabaseClient | null> {
  // Inline env checks (not `cloudEnabled`) so unconfigured builds drop the dynamic import entirely at build time.
  if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY) return Promise.resolve(null)
  client ??= import('@supabase/supabase-js').then((m) => m.createClient(import.meta.env.VITE_SUPABASE_URL as string, import.meta.env.VITE_SUPABASE_ANON_KEY as string, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }))
  return client
}
