// Supabase client setup for Next.js App Router (Client Components only)
import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';

declare global {
  interface Window {
    __supabase_client__?: SupabaseClient;
  }
}

let browserClient: SupabaseClient | null = null;

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Handle missing credentials during build/SSR
  if (!supabaseUrl || !supabaseAnonKey) {
    if (typeof window === 'undefined') {
      console.warn("Supabase credentials missing during build. Returning mock client.");
      return {
        auth: {
          getSession: async () => ({ data: { session: null }, error: null }),
          onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
        },
        from: () => ({
          select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }),
          upsert: async () => ({ error: null }),
        }),
      } as any;
    }
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required");
  }

  if (typeof window !== 'undefined' && window.__supabase_client__) {
    return window.__supabase_client__;
  }

  if (!browserClient) {
    browserClient = createSupabaseClient(supabaseUrl, supabaseAnonKey, {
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

