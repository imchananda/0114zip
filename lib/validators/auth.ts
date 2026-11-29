import { z } from 'zod';

export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .regex(
      USERNAME_REGEX,
      'Username must be 3-24 characters (letters, numbers, or underscore).'
    )
    .transform((v) => v.toLowerCase()),
  displayName: z
    .string()
    .trim()
    .min(1, 'Display name is required (max 50 characters).')
    .max(50, 'Display name is required (max 50 characters).'),
  password: z
    .string()
    .min(6, 'Password must be between 6 and 128 characters.')
    .max(128, 'Password must be between 6 and 128 characters.'),
  turnstileToken: z.string().optional().default(''),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, 'Please enter your username and password.'),
  password: z.string().min(1, 'Please enter your username and password.'),
});

export const analyticsSchema = z.object({
  path: z.string().trim().min(1, 'Invalid path').max(500, 'Invalid path'),
});

function isSafeNotificationLink(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const broadcastNotificationSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Missing required fields')
    .max(200, 'Title exceeds maximum length'),
  type: z.string().trim().min(1, 'Missing required fields').max(64),
  body: z
    .string()
    .trim()
    .max(1000, 'Body exceeds maximum length')
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  link: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((v) => (v && v.length > 0 && isSafeNotificationLink(v) ? v : null)),
});
