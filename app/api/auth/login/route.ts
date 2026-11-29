import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createSupabaseServer, getAdminClient } from '@/lib/supabase';
import { rateLimitAuth } from '@/lib/ratelimit';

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

  try {
    const body = await req.json();
    const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { error: 'Please enter your username and password.' },
        { status: 400 }
      );
    }

    let emailToAuth = rawIdentifier;

    if (!rawIdentifier.includes('@')) {
      const normalizedUsername = rawIdentifier.toLowerCase();
      const admin = getAdminClient();

      // Look up user by username in public.users to support both synthetic and real-email accounts (e.g. admins)
      const { data: userRow } = await admin
        .from('users')
        .select('id')
        .ilike('username', normalizedUsername)
        .maybeSingle();

      if (userRow?.id) {
        const { data: authUserData } = await admin.auth.admin.getUserById(userRow.id);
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
    });
  } catch (err) {
    console.error('[Auth/Login] Unexpected error:', err);
    return NextResponse.json({ error: 'Login failed. Please try again.' }, { status: 500 });
  }
}
