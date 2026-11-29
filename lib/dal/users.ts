import { getAdminClient } from '@/lib/supabase';

/**
 * Explicit non-sensitive columns on public.users allowed for client/anon SELECT.
 * Keep in sync with column-level GRANTs in supabase/migration_security_rls_2026.sql.
 */
export const PUBLIC_USER_COLUMNS =
  'id, username, display_name, avatar_url, banner_url, role, points, level, badges, bio, fandom_since, created_at';

export async function findUserIdByUsername(username: string): Promise<string | null> {
  const admin = getAdminClient();
  const { data } = await admin
    .from('users')
    .select('id')
    .ilike('username', username.trim().toLowerCase())
    .maybeSingle();

  return data?.id ?? null;
}

export async function upsertPublicUserProfile(params: {
  id: string;
  username: string;
  displayName: string;
}): Promise<void> {
  const admin = getAdminClient();
  await admin.from('users').upsert(
    {
      id: params.id,
      username: params.username.trim().toLowerCase(),
      display_name: params.displayName.trim(),
    },
    { onConflict: 'id' }
  );
}
