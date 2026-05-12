// Supabase client setup for Next.js App Router (Client Components only)
import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';

declare global {
  interface Window {
    __supabase_client__?: SupabaseClient;
  }
}

let browserClient: SupabaseClient | null = null;

export function createClient() {
  if (typeof window !== 'undefined' && window.__supabase_client__) {
    return window.__supabase_client__;
  }

  if (!browserClient) {
    browserClient = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });

    if (typeof window !== 'undefined') {
      window.__supabase_client__ = browserClient;
    }
  }

  return browserClient;
}
