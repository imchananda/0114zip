import { describe, expect, it } from 'vitest';
import {
  analyticsSchema,
  broadcastNotificationSchema,
  loginSchema,
  registerSchema,
} from './auth';

describe('auth & API Zod validators', () => {
  it('normalizes valid username on register', () => {
    const res = registerSchema.safeParse({
      username: '  Lunar_Fan99 ',
      displayName: 'Lunar',
      password: 'password123',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.username).toBe('lunar_fan99');
    }
  });

  it('rejects invalid username characters', () => {
    const res = registerSchema.safeParse({
      username: 'bad user!',
      displayName: 'Lunar',
      password: 'password123',
    });
    expect(res.success).toBe(false);
  });

  it('requires non-empty identifier and password for login', () => {
    expect(loginSchema.safeParse({ identifier: '', password: '123' }).success).toBe(false);
    expect(loginSchema.safeParse({ identifier: 'lunar', password: '123' }).success).toBe(true);
  });

  it('sanitizes unsafe notification links (e.g. javascript:)', () => {
    const res = broadcastNotificationSchema.safeParse({
      title: 'Hello',
      type: 'system',
      link: 'javascript:alert(1)',
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.link).toBeNull();
    }
  });

  it('validates analytics path length', () => {
    expect(analyticsSchema.safeParse({ path: '/th' }).success).toBe(true);
    expect(analyticsSchema.safeParse({ path: '' }).success).toBe(false);
  });
});
