import { NextRequest, NextResponse } from 'next/server';
import { getAdminClient } from '@/lib/supabase';
import { verifyAdmin } from '@/lib/auth';

type UserRow = { id: string };

function sanitizeNotificationLink(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

// GET /api/admin/notifications — fetch recent broadcast history
export async function GET(req: NextRequest) {
  if (!(await verifyAdmin(req))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from('user_notifications')
      .select('type, title, body, link, created_at')
      .order('created_at', { ascending: false })
      .limit(300);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Deduplicate broadcasts: same title sent within the same minute = 1 broadcast
    const seen = new Map<string, { count: number; type: string; title: string; body: string | null; link: string | null; created_at: string }>();
    for (const n of data ?? []) {
      const key = `${n.title}||${(n.created_at ?? '').substring(0, 16)}`;
      if (seen.has(key)) {
        seen.get(key)!.count++;
      } else {
        seen.set(key, { count: 1, type: n.type, title: n.title, body: n.body, link: n.link, created_at: n.created_at });
      }
    }

    return NextResponse.json([...seen.values()].slice(0, 30));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await verifyAdmin(req))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await req.json();
    const title = typeof payload.title === 'string' ? payload.title.trim() : '';
    const type = typeof payload.type === 'string' ? payload.type.trim() : '';
    const body = typeof payload.body === 'string' ? payload.body.trim() : null;
    const link = sanitizeNotificationLink(payload.link);

    if (!title || !type) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    if (title.length > 200 || (body && body.length > 1000)) {
      return NextResponse.json({ error: 'Title or body exceeds maximum length' }, { status: 400 });
    }

    const adminClient = getAdminClient();

    // Get all users
    const { data: users, error: usersErr } = await adminClient.from('users').select('id');
    if (usersErr) {
      return NextResponse.json({ error: 'Failed to retrieve users' }, { status: 500 });
    }

    if (!users || users.length === 0) {
      return NextResponse.json({ message: 'No users found to notify' });
    }

    const notifications = (users as UserRow[]).map((u) => ({
      user_id: u.id,
      type,
      title,
      body,
      link,
      is_read: false,
    }));

    const { error: insertErr } = await adminClient.from('user_notifications').insert(notifications);
    if (insertErr) throw insertErr;

    return NextResponse.json({ success: true, count: users.length });
  } catch (error: unknown) {
    console.error('Broadcast Error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
