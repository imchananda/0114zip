import { cache } from 'react';
import { createServerClient } from '@supabase/ssr';
import { getAdminClient } from '@/lib/supabase';
import { cookies } from 'next/headers';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Short-lived in-memory role cache (20s TTL) to avoid repeated DB round-trips across parallel admin APIs
const ROLE_CACHE_TTL_MS = 20_000;
const roleCache = new Map<string, { role: string | null; expiresAt: number }>();

/**
 * Creates a server-side Supabase client using @supabase/ssr.
 * Wrapped in React cache() for per-request deduplication.
 */
export const createClient = cache(async () => {
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Ignored if called from a Server Component
        }
      },
    },
  });
});

const getCachedUser = cache(async () => {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  return user;
});

export const getAuthUserRole = cache(async (_req?: unknown): Promise<string | null> => {
  void _req;
  try {
    const user = await getCachedUser();
    if (!user) return null;

    const now = Date.now();
    const cached = roleCache.get(user.id);
    if (cached && now < cached.expiresAt) {
      return cached.role;
    }

    const admin = getAdminClient();
    const { data: profile } = await admin
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single();

    const role = profile?.role ?? null;
    roleCache.set(user.id, { role, expiresAt: now + ROLE_CACHE_TTL_MS });
    return role;
  } catch {
    return null;
  }
});

/**
 * Verify that the request is from an admin or moderator user.
 */
export async function verifyAdmin(_req?: unknown): Promise<boolean> {
  void _req;
  try {
    const role = await getAuthUserRole();
    return role === 'admin' || role === 'moderator';
  } catch {
    return false;
  }
}

/**
 * Get the authenticated user's ID from the request.
 * Returns null if not authenticated.
 */
export async function getAuthUserId(_req?: unknown): Promise<string | null> {
  void _req;
  try {
    const user = await getCachedUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}
