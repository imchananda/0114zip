/**
 * Server-side Cloudflare Turnstile verification.
 * Requires TURNSTILE_SECRET_KEY in environment variables for production.
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string
): Promise<{ success: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[Turnstile] TURNSTILE_SECRET_KEY is not configured in production.');
      return { success: false, error: 'Bot verification is not configured.' };
    }
    // Allow local development without Turnstile keys configured
    console.warn('[Turnstile] TURNSTILE_SECRET_KEY missing in dev; skipping verification.');
    return { success: true };
  }

  if (!token || typeof token !== 'string' || !token.trim()) {
    return { success: false, error: 'Please complete the bot verification.' };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token.trim(),
    });
    if (remoteIp) body.set('remoteip', remoteIp);

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!res.ok) {
      return { success: false, error: 'Bot verification service unavailable.' };
    }

    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
    if (!data.success) {
      return { success: false, error: 'Bot verification failed. Please try again.' };
    }

    return { success: true };
  } catch {
    return { success: false, error: 'Bot verification error.' };
  }
}
