import { NextRequest, NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase';
import { rateLimitAuth } from '@/lib/ratelimit';
import { verifyTurnstileToken } from '@/lib/turnstile';

const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1';

  const { success: rateOk } = await rateLimitAuth.limit(`register_${ip}`);
  if (!rateOk) {
    return NextResponse.json(
      { error: 'Too many registration attempts. Please try again later.' },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const rawUsername = typeof body.username === 'string' ? body.username.trim() : '';
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const turnstileToken = typeof body.turnstileToken === 'string' ? body.turnstileToken : '';

    if (!USERNAME_REGEX.test(rawUsername)) {
      return NextResponse.json(
        { error: 'Username must be 3-24 characters (letters, numbers, or underscore).' },
        { status: 400 }
      );
    }

    if (!displayName || displayName.length > 50) {
      return NextResponse.json(
        { error: 'Display name is required (max 50 characters).' },
        { status: 400 }
      );
    }

    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: 'Password must be between 6 and 128 characters.' },
        { status: 400 }
      );
    }

    const turnstile = await verifyTurnstileToken(turnstileToken, ip);
    if (!turnstile.success) {
      return NextResponse.json({ error: turnstile.error || 'Bot verification failed.' }, { status: 400 });
    }

    const username = rawUsername.toLowerCase();
    const syntheticEmail = `${username}@users.namtanfilm.local`;
    const admin = getAdminClient();

    // Check username uniqueness (case-insensitive)
    const { data: existing } = await admin
      .from('users')
      .select('id')
      .ilike('username', username)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ error: 'This username is already taken.' }, { status: 409 });
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: syntheticEmail,
      password,
      email_confirm: true,
      user_metadata: {
        username,
        display_name: displayName,
      },
    });

    if (createError || !created.user) {
      const msg = createError?.message.toLowerCase().includes('already')
        ? 'This username is already taken.'
        : createError?.message || 'Registration failed.';
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    // Ensure public.users has username & display_name even if DB trigger hasn't been migrated yet
    await admin
      .from('users')
      .upsert(
        {
          id: created.user.id,
          username,
          display_name: displayName,
        },
        { onConflict: 'id' }
      );

    return NextResponse.json({
      success: true,
      userId: created.user.id,
    });
  } catch {
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
