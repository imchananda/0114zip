import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSupabaseServer, getAdminClient } from '@/lib/supabase';
import { rateLimitAuth } from '@/lib/ratelimit';
import { parseJsonBody } from '@/lib/validators/common';
import { loginSchema } from '@/lib/validators/auth';
import { findUserIdByUsername } from '@/lib/dal/users';

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1';

  const { success: rateOk } = await rateLimitAuth.limit(`login_${ip}`);
  if (!rateOk) {
    return NextResponse.json(
      { error: 'Too many login attempts. Please try again later.' },
      { status: 429 }
    );
  }

  const parsed = await parseJsonBody(req, loginSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  const { identifier, password } = parsed.data;

  try {
    let emailToAuth = identifier;

    if (!identifier.includes('@')) {
      const normalizedUsername = identifier.toLowerCase();
      const userId = await findUserIdByUsername(normalizedUsername);

      if (userId) {
        const admin = getAdminClient();
        const { data: authUserData } = await admin.auth.admin.getUserById(userId);
        emailToAuth = authUserData?.user?.email || `${normalizedUsername}@users.namtanfilm.local`;
      } else {
        emailToAuth = `${normalizedUsername}@users.namtanfilm.local`;
      }
    }

    const cookieStore = await cookies();
    const supabase = createSupabaseServer(cookieStore);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailToAuth,
      password,
    });

    if (error || !data.user) {
      console.warn('[Auth/Login] signInWithPassword failed:', error?.message);
      return NextResponse.json(
        { error: error?.message || 'Invalid username or password.' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      userId: data.user.id,
      session: data.session
        ? {
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token,
          }
        : null,
    });
  } catch (err) {
    console.error('[Auth/Login] Unexpected error:', err);
    return NextResponse.json({ error: 'Login failed. Please try again.' }, { status: 500 });
  }
}
