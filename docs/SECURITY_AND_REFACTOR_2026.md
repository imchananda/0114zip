# NamtanFilm Fansite — Security, Auth & Admin Refactor (2026)

## 1. Changelog Summary
- **Database & RLS (`supabase/migration_security_rls_2026.sql`)**:
  - Column-level `REVOKE SELECT` / `GRANT SELECT` on `public.users` to prevent public exposure of `email` and `last_login`.
  - `BEFORE UPDATE` trigger `trg_prevent_user_privilege_escalation` preventing non-admins from modifying `role`, `points`, `level`, `badges`, or `email`.
  - Updated `handle_new_user()` to populate `username` and omit synthetic `@users.namtanfilm.local` emails from `public.users.email`.
  - Added `trg_sync_community_post_likes` trigger for atomic `community_posts.likes` updates.
- **Authentication & Bot Protection**:
  - Added `POST /api/auth/register` with Upstash rate limiting + Cloudflare Turnstile (`lib/turnstile.ts`) + username-only signup (synthetic internal email, `email_confirm: true`, explicit `public.users` upsert).
  - Added `POST /api/auth/login` for server-side Username/Email lookup & session cookie sync, and fixed `createSupabaseServer` `cookieStore.set` `this`-binding in `lib/supabase.ts`.
  - Updated `context/AuthContext.tsx`, `app/[locale]/auth/register/page.tsx`, `app/[locale]/auth/login/page.tsx`, `components/auth/UserMenu.tsx`, `messages/th.json`, and `messages/en.json` to support **Username + Password** without Google OAuth or leaking synthetic emails.
  - Added `components/auth/TurnstileWidget.tsx` and updated CSP in `next.config.mjs` for `challenges.cloudflare.com`.
- **API & Middleware Security**:
  - Replaced legacy `admin_session` JWT in `app/api/admin/notifications/route.ts` with `verifyAdmin()`.
  - Added HTML escaping in `middleware.ts` Maintenance Mode and server-side Supabase session gate for `/admin/*`.
  - Added magic-byte image validation (`lib/upload-validation.ts`) in `app/api/admin/upload/route.ts` and `app/api/admin/profile/route.ts`.
  - Hardened `app/api/proxy-image/route.ts` (HTTPS-only, `image/*` Content-Type check, 10MB limit), `app/api/works/route.ts` & `app/api/admin/users/route.ts` (PostgREST search sanitization), and `app/api/admin/revalidate/route.ts` (`timingSafeEqual`).
  - Restricted `PUT /api/admin/settings` and `app/admin/actions.ts` to `admin` role only (`moderator` cannot edit `site_settings`).
- **Performance & Admin UI Refactor**:
  - Moved `Fraunces` and `Plus_Jakarta_Sans` from render-blocking CSS `@import` in `app/globals.css` to `next/font/google` in `app/layout.tsx`.
  - Fixed `app/[locale]/community/page.tsx` to use `@/i18n/routing` `Link` and atomic likes.
  - Refactored `app/admin/layout.tsx`, `components/admin/AdminSidebar.tsx`, and `app/admin/dashboard/page.tsx` with `lucide-react` icons, design tokens, parallel `Promise.allSettled` fetching, and non-blocking toast notifications.
  - Reorganized `AdminSidebar` into 4 domain pillars (`1. ภาพรวม`, `2. ศิลปิน & สถิติ`, `3. คลังผลงาน & ตารางงาน`, `4. คอมมูนิตี้ & ระบบ`), unified Social Stats routes with `SocialStatsTabs`, added a Schedule Source Hub banner in `app/admin/schedule/page.tsx`, and expanded `ADMIN_CONTENT_TYPES` (`series`, `film`, `variety`, `music`, `commercial`) across `lib/content-constants.ts`, `lib/schedule/aggregate.ts`, `app/admin/content/page.tsx`, and `app/[locale]/works/page.tsx`.

- **Modern Stack Upgrade (Level 2)**:
  - Upgraded **Next.js** to `^16.4.6` (Turbopack), **React / React DOM** to `^19.3.1`, **eslint-config-next** to `^16.4.6`, and **Tailwind CSS** to `^4` (`@tailwindcss/postcss` + `@import "tailwindcss"` + `@config "../tailwind.config.ts"` in `app/globals.css`).
  - Installed `react-is` (for Recharts compatibility on React 19) and `zod`; removed unused `bcryptjs`, `@types/bcryptjs`, and `jose`.
  - Updated `useRef` initializers for React 19 (`app/[locale]/works/page.tsx`) and `revalidateTag(tag, 'max')` signatures for Next.js 16 (`app/admin/actions.ts`, `app/api/admin/revalidate/route.ts`, `app/api/admin/settings/route.ts`).
  - Added Clean DAL (`lib/dal/users.ts`), Zod validation layer (`lib/validators/common.ts`, `lib/validators/auth.ts`), unit tests (`lib/validators/auth.test.ts`), and GitHub Actions CI (`.github/workflows/ci.yml`).

## 2. Deployment Guide
1. **Run SQL Migration in Supabase**:
   - Open Supabase Dashboard → SQL Editor → run `supabase/migration_security_rls_2026.sql`.
2. **Configure Environment Variables (`.env` / Vercel)**:
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` — Cloudflare Turnstile Site Key
   - `TURNSTILE_SECRET_KEY` — Cloudflare Turnstile Secret Key
   - Ensure `SUPABASE_SERVICE_ROLE_KEY`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` are set in Production.

## 3. Rollback Plan
- A backup git branch `backup/pre-refactor` was created prior to all edits.
- To revert code changes: `git checkout backup/pre-refactor`
- To revert database triggers/grants: drop triggers `trg_prevent_user_privilege_escalation` and `trg_sync_community_post_likes` if needed.
