import { NextResponse } from 'next/server';
import type { z } from 'zod';

/**
 * Safely parse and validate a JSON request body against a Zod schema.
 */
export async function parseJsonBody<T extends z.ZodTypeAny>(
  req: Request,
  schema: T
): Promise<{ data: z.infer<T>; errorResponse?: never } | { data?: never; errorResponse: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return {
      errorResponse: NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 }),
    };
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      errorResponse: NextResponse.json(
        { error: firstIssue?.message || 'Validation failed.' },
        { status: 400 }
      ),
    };
  }

  return { data: parsed.data };
}
