import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { rateLimitAPI } from '@/lib/ratelimit';
import { parseJsonBody } from '@/lib/validators/common';
import { analyticsSchema } from '@/lib/validators/auth';

// POST /api/analytics — log a page view
export async function POST(req: NextRequest) {
  // Rate-limit by IP to prevent analytics DB bloat
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? req.headers.get('x-real-ip') ?? 'unknown';
  const { success } = await rateLimitAPI.limit(ip);
  if (!success) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const parsed = await parseJsonBody(req, analyticsSchema);
  if (parsed.errorResponse) return parsed.errorResponse;

  try {
    const { path } = parsed.data;

    // Get country from Vercel/Cloudflare headers
    const country =
      req.headers.get('x-vercel-ip-country') ||
      req.headers.get('cf-ipcountry') ||
      null;

    const userAgent = req.headers.get('user-agent') || null;

    const pageViews = supabase.from('page_views') as unknown as {
      insert: (values: { path: string; country: string | null; user_agent: string | null }) => Promise<unknown>;
    };
    await pageViews.insert({
      path,
      country,
      user_agent: userAgent,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
