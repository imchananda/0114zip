import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { rateLimitAPI, rateLimitAuth } from '@/lib/ratelimit';
import createIntlMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const intlMiddleware = createIntlMiddleware(routing);

// Routes to apply rate limiting depending on strictness
const API_ROUTES_PREFIX = '/api/';

// In-memory cache for maintenance flag (refresh every 5 min)
// Querying Supabase REST directly avoids an internal HTTP round-trip through Next.js routing
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
let maintenanceCached: { enabled: boolean; message: string } | null = null;
let maintenanceCacheExpiry = 0;

async function getMaintenanceSettings(): Promise<{ enabled: boolean; message: string }> {
  const now = Date.now();
  if (maintenanceCached && now < maintenanceCacheExpiry) return maintenanceCached;
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/site_settings?select=key,value&key=eq.maintenance`,
      {
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(1500),
      }
    );
    if (res.ok) {
      const rows: { key: string; value: Record<string, unknown> }[] = await res.json();
      const value = rows?.[0]?.value ?? {};
      const enabled = typeof value.enabled === 'boolean' ? value.enabled : false;
      const message = typeof value.message === 'string' ? value.message : 'เว็บไซต์กำลังปรับปรุง กรุณากลับมาใหม่ภายหลัง';
      maintenanceCached = {
        enabled,
        message,
      };
      maintenanceCacheExpiry = now + 300_000;
      return maintenanceCached;
    }
  } catch {}
  return { enabled: false, message: '' };
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Support accidental locale-prefixed admin URLs, e.g. /en/admin/dashboard -> /admin/dashboard
  const localePrefixedAdmin = path.match(/^\/([^/]+)\/admin(\/.*)?$/);
  if (localePrefixedAdmin && routing.locales.includes(localePrefixedAdmin[1] as (typeof routing.locales)[number])) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = `/admin${localePrefixedAdmin[2] ?? ''}`;
    return NextResponse.redirect(redirectUrl);
  }
  
  // Only apply rate limiting to specific sensitive routes
  const isApiRoute = path.startsWith(API_ROUTES_PREFIX);
  const isAuthRoute = path.includes('/auth/login') || path.includes('/auth/register') || path.startsWith('/api/auth');
  const isAdminRoute = path.startsWith('/admin');

  // Determine IP
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || request.headers.get('x-real-ip') || '127.0.0.1';

  if (isAuthRoute) {
    // 1. Strict Limiter for Auth Routes
    const { success, limit, remaining } = await rateLimitAuth.limit(`auth_${ip}`);
    
    if (!success) {
      if (path.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'Too Many Requests', message: 'You have exceeded the allowed limit for authentication attempts. Please try again later.' },
          { status: 429, headers: { 'X-RateLimit-Limit': limit.toString(), 'X-RateLimit-Remaining': remaining.toString() } }
        );
      }
      return new NextResponse(
        `Too Many Requests. You are being rate limited. Please try again later.`,
        { status: 429, headers: { 'Content-Type': 'text/plain' } }
      );
    }
  } else if (isApiRoute) {
    // 2. Moderate Limiter for Standard API Routes
    const { success, limit, remaining } = await rateLimitAPI.limit(`api_${ip}`);
    
    if (!success) {
      return NextResponse.json(
        { error: 'Too Many Requests', message: 'API rate limit exceeded.' },
        { status: 429, headers: { 'X-RateLimit-Limit': limit.toString(), 'X-RateLimit-Remaining': remaining.toString() } }
      );
    }
  }

  // Server-side session gate for /admin routes (defense-in-depth alongside AdminGate & API verifyAdmin)
  if (isAdminRoute && SUPABASE_URL && SUPABASE_ANON_KEY) {
    const response = NextResponse.next();
    const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/auth/login';
      loginUrl.searchParams.set('next', path);
      return NextResponse.redirect(loginUrl);
    }
    return response;
  }

  // Skip i18n + maintenance check for /admin and /api
  if (isAdminRoute || isApiRoute || path.startsWith('/auth/callback')) {
    return NextResponse.next();
  }

  // ── Maintenance Mode ──────────────────────────────────────────────────────
  // Only check for non-admin, non-api page routes
  if (!isAdminRoute && !isApiRoute) {
    const { enabled, message } = await getMaintenanceSettings();
    if (enabled) {
      // Allow /auth pages so admins can still log in
      const isAuthPage = path.includes('/auth/');
      if (!isAuthPage) {
        const safeMessage = escapeHtml(message);
        return new NextResponse(
          `<!doctype html><html lang="th"><head><meta charset="utf-8"><title>กำลังปรับปรุง</title>
          <meta name="viewport" content="width=device-width,initial-scale=1">
          <style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#141413;color:#faf9f5;}
          .box{text-align:center;padding:2rem;max-width:400px;}h1{font-size:2rem;margin-bottom:1rem;}p{color:#87867f;}</style>
          </head><body><div class="box"><div style="font-size:3rem;margin-bottom:1rem">🔧</div>
          <h1>กำลังปรับปรุง</h1><p>${safeMessage}</p></div></body></html>`,
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Retry-After': '3600' } }
        );
      }
    }
  }

  return intlMiddleware(request);
}

/**
 * Configure standard Next.js Matcher to target pages/apis efficiently
 */
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - mascot (our static images like mascot/)
     * - api routes (optional bypass in matcher itself, but we handle in code)
     */
    '/((?!_next/static|_next/image|favicon.ico|manifest.json|sw.js|workbox-.*\.js|mascot/|icons/|.*\.(?:svg|png|jpg|jpeg|gif|webp|ico|json)$).*)',
    // Match locales explicitly if needed
  ],
};
