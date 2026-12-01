import { NextRequest, NextResponse } from 'next/server';
import { getAuthUserRole } from '@/lib/auth';
import { getAdminClient } from '@/lib/supabase';

type ServiceCheck = {
  id: string;
  name: string;
  status: 'ok' | 'warn' | 'error';
  latencyMs: number;
  detail: string;
};

async function measureCheck(
  id: string,
  name: string,
  fn: () => Promise<{ status: 'ok' | 'warn' | 'error'; detail: string }>
): Promise<ServiceCheck> {
  const start = performance.now();
  try {
    const res = await fn();
    return {
      id,
      name,
      status: res.status,
      latencyMs: Math.round(performance.now() - start),
      detail: res.detail,
    };
  } catch (err) {
    return {
      id,
      name,
      status: 'error',
      latencyMs: Math.round(performance.now() - start),
      detail: err instanceof Error ? err.message : 'Check failed',
    };
  }
}

export async function GET(req: NextRequest) {
  const role = await getAuthUserRole(req);
  if (role !== 'admin') {
    return NextResponse.json({ error: role ? 'Forbidden: Admins only' : 'Unauthorized' }, { status: role ? 403 : 401 });
  }

  const admin = getAdminClient();

  const [dbCheck, authCheck, storageCheck, redisCheck, turnstileCheck] = await Promise.all([
    measureCheck('supabase_db', 'Supabase PostgreSQL', async () => {
      const { count, error } = await admin
        .from('content_items')
        .select('id', { count: 'exact', head: true });
      if (error) return { status: 'error', detail: error.message };
      return { status: 'ok', detail: `Connected · ${count ?? 0} content_items` };
    }),

    measureCheck('supabase_auth', 'Supabase Auth (Service Role)', async () => {
      const hasServiceKey = Boolean(
        process.env.SUPABASE_SERVICE_ROLE_KEY &&
          process.env.SUPABASE_SERVICE_ROLE_KEY !== 'YOUR_SERVICE_ROLE_KEY_HERE'
      );
      if (!hasServiceKey) {
        return { status: 'warn', detail: 'SUPABASE_SERVICE_ROLE_KEY not configured' };
      }
      const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
      if (error) return { status: 'error', detail: error.message };
      return { status: 'ok', detail: `Connected · ${data?.users?.length ?? 0}+ auth users` };
    }),

    measureCheck('supabase_storage', 'Supabase Storage Buckets', async () => {
      const { data, error } = await admin.storage.listBuckets();
      if (error) return { status: 'error', detail: error.message };
      const names = (data ?? []).map((b) => b.name).join(', ');
      return { status: 'ok', detail: `Buckets: ${names || 'none'}` };
    }),

    measureCheck('upstash_redis', 'Upstash Redis (Rate Limiter)', async () => {
      const url = process.env.UPSTASH_REDIS_REST_URL;
      const token = process.env.UPSTASH_REDIS_REST_TOKEN;
      if (!url || !token) {
        return { status: 'warn', detail: 'Not configured (running in Fail-Open mode)' };
      }
      const res = await fetch(`${url}/ping`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(1500),
      });
      if (!res.ok) return { status: 'warn', detail: `Unreachable (${res.status}) · Fail-Open active` };
      return { status: 'ok', detail: 'Connected (PONG)' };
    }),

    measureCheck('turnstile', 'Cloudflare Turnstile', async () => {
      const hasSite = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
      const hasSecret = Boolean(process.env.TURNSTILE_SECRET_KEY);
      if (hasSite && hasSecret) return { status: 'ok', detail: 'Site Key & Secret Key configured' };
      if (hasSite || hasSecret) return { status: 'warn', detail: 'Partial keys configured' };
      return { status: 'warn', detail: 'Keys not configured' };
    }),
  ]);

  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    runtime: {
      nodeVersion: process.version,
      nodeEnv: process.env.NODE_ENV || 'development',
      region: process.env.VERCEL_REGION || 'local',
      framework: 'Next.js 16.4.6 + React 19.3.1 + Tailwind CSS v4',
    },
    services: [dbCheck, authCheck, storageCheck, redisCheck, turnstileCheck],
  });
}
