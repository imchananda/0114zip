# NamtanFilm Fansite — Gemini Mandates

ไฟล์นี้คือ "กฎเหล็ก" และ "แนวทางการทำงาน" ของ Gemini CLI สำหรับโปรเจกต์ NamtanFilm Fansite (Redesign 2026) เพื่อรักษาความเป็นเอกภาพและความพรีเมียมของเว็บไซต์

## 1. Visual & Design Mandates (Magazine Style)

- **Design Tokens First**: ห้ามใช้รหัสสีแบบ Hardcoded (Hex/RGB) ใน JSX เด็ดขาด ให้ใช้ Tailwind Classes หรือ CSS Variables เสมอ:
  - สีพื้นหลัง: `bg-[var(--color-bg)]`, `bg-surface`
  - สีข้อความ: `text-primary`, `text-muted`, `text-accent`
  - สีแบรนด์: `namtan-primary`, `film-primary`, `bg-nf-gradient`
- **Typography Standards**:
  - หัวข้อ (Headings): ใช้ `font-display` (Georgia) เสมอ เพื่ออารมณ์นิตยสาร
  - เนื้อหา (Body): ใช้ `font-body` (Inter) และ `font-thai` (Noto Sans Thai)
  - ตัวเลข: ใช้ `tabular-nums` สำหรับสถิติที่ต้องการความแม่นยำ
- **Vertical Rhythm**:
  - ระยะห่างระหว่าง Section ในหน้าแรกและหน้าหลัก: ใช้ `py-24 md:py-32` เป็นมาตรฐาน
  - การ์ดและคอมโพเนนต์: ใช้มุมมนขนาดใหญ่ (`rounded-2xl` หรือ `rounded-[2rem]`)

## 2. Technical & Integrity Mandates

- **Logic Preservation**: การแก้ไขต้องเป็นแบบ "Visual Refactor" เท่านั้น ห้ามแก้ไข Business Logic, Auth flows, i18n structure หรือ Supabase contracts โดยไม่มีคำสั่งเฉพาะเจาะจง
- **Auth & Privacy (Username-Only + Turnstile, No Google OAuth)**:
  - ระบบสมาชิกฝั่งแฟนคลับใช้ **Username + Password + Cloudflare Turnstile** เท่านั้น (ไม่เก็บ Email จริง และไม่ใช้ Google OAuth / `Access with Google`)
  - การสมัครสมาชิกผ่าน `/api/auth/register` และเข้าสู่ระบบผ่าน `/api/auth/login` (รองรับการค้นหา `username` ฝั่ง Server และซิงก์ Session กลับ Client)
  - ใน `createSupabaseServer` ต้องเรียก `cookieStore.set(...)` บน `cookieStore` โดยตรงเพื่อรักษา `this` binding
- **Security, RLS & RBAC Boundaries**:
  - ตาราง `public.users` จำกัดสิทธิ์ระดับคอลัมน์ (ซ่อน `email`, `last_login` จาก `anon`/`authenticated`): **ห้ามใช้ `.select('*')`** บน `users` จาก Client/Anon เด็ดขาด ให้ระบุชื่อคอลัมน์ที่อนุญาตชัดเจนเสมอ
  - `moderator` สามารถจัดการเนื้อหาทั่วไปได้ แต่ **ห้าม** แก้ไข `site_settings`, `users`, หรือสั่งล้าง Global Cache (จำกัดเฉพาะ `role === 'admin'` ผ่าน `getAuthUserRole`)
  - Admin APIs ทั้งหมดต้องตรวจสอบสิทธิ์ผ่าน `verifyAdmin()` / `getAuthUserRole()` ใน `lib/auth.ts` เท่านั้น (ห้ามใช้ Legacy JWT/Cookie)
  - การอัปโหลดรูปฝั่ง Server ต้องตรวจ Magic Bytes ผ่าน `detectImageFromBuffer()` ใน `lib/upload-validation.ts`
  - Rate Limiter (`lib/ratelimit.ts`) ต้องทำงานแบบ Fail-open (`withFailOpen`) เพื่อไม่ให้ Middleware/API ล่มเป็น 404 หาก Redis เชื่อมต่อไม่ได้
- **Internationalization (i18n)**:
  - ทุกข้อความที่แสดงผลต้องผ่าน `useTranslations` (next-intl)
  - หน้าที่อยู่ใน `app/[locale]` ต้องใช้ Link และ Hooks จาก `@/i18n/routing`
  - หน้า Admin (นอก `[locale]`) ห้ามใช้ `next-intl` ให้ใช้ `next/link` ปกติ
- **Validation**:
  - หลังการแก้ไขทุกครั้ง ต้องรันทั้ง `npx tsc --noEmit` และ `npm run lint` (ต้องผ่าน 0 errors)
  - ตรวจสอบ "Hydration Mismatch" เสมอ โดยใช้สถานะ `mounted` สำหรับคอมโพเนนต์ที่มีการสุ่มค่าหรือใช้ Browser APIs (เช่น Recharts)

## 3. Component Patterns

- **Cards**: ต้องมีสถานะ Hover ที่นุ่มนวล (`transition-all duration-500`) และรักษาความพรีเมียมด้วย Border และ Shadow บางๆ
- **Mascot (Luna)**: ใช้คอมโพเนนต์ `Mascot` สำหรับสถานะ Empty State หรือ Loading เพื่อเพิ่มความเป็นมิตร
- **Admin Shell**: เน้นความสะอาดตาและความเป็นระเบียบ ใช้ไอคอนจาก `lucide-react` และ Toast Notification แทน Emoji หรือ `window.alert()` และซ่อนเมนูระบบ (`superOnly`) จาก `moderator`

---
*Last Updated: November 2026*
