import { NextRequest, NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase';
import { rateLimitAuth } from '@/lib/ratelimit';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { parseJsonBody } from '@/lib/validators/common';
import { registerSchema } from '@/lib/validators/auth';
import { findUserIdByUsername, upsertPublicUserProfile } from '@/lib/dal/users';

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

  const parsed = await parseJsonBody(req, registerSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  const { username, displayName, password, turnstileToken } = parsed.data;

  const turnstile = await verifyTurnstileToken(turnstileToken, ip);
  if (!turnstile.success) {
    return NextResponse.json(
      { error: turnstile.error || 'Bot verification failed.' },
      { status: 400 }
    );
  }

  try {
    const existingId = await findUserIdByUsername(username);
    if (existingId) {
      return NextResponse.json({ error: 'This username is already taken.' }, { status: 409 });
    }

    const admin = getAdminClient();
    const syntheticEmail = `${username}@users.namtanfilm.local`;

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

    await upsertPublicUserProfile({
      id: created.user.id,
      username,
      displayName,
    });

    return NextResponse.json({
      success: true,
      userId: created.user.id,
    });
  } catch {
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
