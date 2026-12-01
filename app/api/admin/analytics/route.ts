import { NextRequest, NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase';
import { verifyAdmin } from '@/lib/auth';

type PageViewRow = {
  created_at: string;
  country: string | null;
  path: string;
};

// GET /api/admin/analytics?days=7
export async function GET(req: NextRequest) {
  if (!(await verifyAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const daysRaw = parseInt(req.nextUrl.searchParams.get('days') || '7', 10);
  const days = Number.isFinite(daysRaw) ? Math.max(1, Math.min(daysRaw, 365)) : 7;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const admin = getAdminClient();

  // Single consolidated query instead of 4 sequential queries on page_views
  const { data, count, error } = await admin
    .from('page_views')
    .select('created_at, country, path', { count: 'exact' })
    .gte('created_at', since)
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const viewsByDay: Record<string, number> = {};
  const countryCounts: Record<string, number> = {};
  const pathCounts: Record<string, number> = {};

  for (const row of (data as PageViewRow[] | null) ?? []) {
    const day = row.created_at.slice(0, 10);
    viewsByDay[day] = (viewsByDay[day] || 0) + 1;
    if (row.country) {
      countryCounts[row.country] = (countryCounts[row.country] || 0) + 1;
    }
    if (row.path) {
      pathCounts[row.path] = (pathCounts[row.path] || 0) + 1;
    }
  }

  const topCountries = Object.entries(countryCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([country, c]) => ({ country, count: c }));

  const topPages = Object.entries(pathCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([path, c]) => ({ path, count: c }));

  return NextResponse.json({
    totalViews: count ?? 0,
    viewsByDay,
    topCountries,
    topPages,
    days,
  });
}
