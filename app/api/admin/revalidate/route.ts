import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';
import { timingSafeEqual } from 'crypto';

type RevalidateBody = {
  tag?: string;
  path?: string;
  type?: 'page' | 'layout';
};

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function POST(request: NextRequest) {
  try {
    // 1. ตรวจสอบสิทธิ์ (Admin Only)
    const authHeader = request.headers.get('authorization');
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!serviceKey || serviceKey === 'YOUR_SERVICE_ROLE_KEY_HERE') {
      return NextResponse.json({ error: 'Service Role Key is not configured' }, { status: 500 });
    }

    const expected = `Bearer ${serviceKey}`;
    if (!authHeader || !safeCompare(authHeader, expected)) {
      return NextResponse.json({ error: 'Unauthorized: Invalid Admin Secret' }, { status: 401 });
    }

    const body = (await request.json()) as RevalidateBody;
    const { tag, path, type } = body;

    // 2. สั่งล้าง Cache (On-Demand Revalidation)
    if (tag) {
      revalidateTag(tag, 'max');
      return NextResponse.json({ revalidated: true, tag, now: Date.now() });
    }

    if (path) {
      revalidatePath(path, type || 'page');
      return NextResponse.json({ revalidated: true, path, type: type || 'page', now: Date.now() });
    }

    return NextResponse.json({ error: 'Missing "tag" or "path" in request body' }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
