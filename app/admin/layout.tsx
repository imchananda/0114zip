import Link from 'next/link';
import { ShieldAlert, UserCheck, ArrowLeft, LogIn } from 'lucide-react';
import { getAuthUserId, getAuthUserRole } from '@/lib/auth';
import AdminSidebar from '@/components/admin/AdminSidebar';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [userId, role] = await Promise.all([getAuthUserId(), getAuthUserRole()]);
  const isAuthorized = role === 'admin' || role === 'moderator';

  if (!userId || !isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg)] px-4">
        <div className="w-full max-w-sm text-center space-y-6 bg-surface border border-theme/60 rounded-[2rem] p-10 shadow-xl">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-panel border border-theme/50 flex items-center justify-center text-[var(--color-accent)]">
            {userId ? <ShieldAlert className="w-8 h-8" /> : <UserCheck className="w-8 h-8" />}
          </div>
          <div>
            <h2 className="font-display text-2xl text-[var(--color-text-primary)] mb-2">
              {userId ? 'ไม่มีสิทธิ์เข้าถึง' : 'กรุณาเข้าสู่ระบบ'}
            </h2>
            <p className="text-sm text-[var(--color-text-muted)]">
              {userId ? 'บัญชีนี้ไม่ใช่ Admin หรือ Moderator' : 'เข้าสู่ระบบด้วยบัญชีที่มีสิทธิ์ Admin'}
            </p>
          </div>
          <div className="flex flex-col gap-3">
            {!userId && (
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-nf-gradient text-deep-dark rounded-2xl text-sm font-semibold hover:opacity-90 transition-opacity shadow-md"
              >
                <LogIn className="w-4 h-4" />
                เข้าสู่ระบบ
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              กลับหน้าหลัก
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text-primary)] flex">
      <AdminSidebar />
      <main className="flex-1 min-w-0 pb-20 md:pb-0">
        {children}
      </main>
    </div>
  );
}
