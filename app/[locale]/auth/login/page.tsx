'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Link, useRouter } from '@/i18n/routing';
import { useAuth } from '@/context/AuthContext';
import { useTranslations } from 'next-intl';
import { ArrowLeft, User, Lock, LogIn } from 'lucide-react';

export default function LoginPage() {
  const t = useTranslations('auth');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { signIn } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState(() =>
    searchParams.get('error') === 'oauth_failed' ? t('oauthFailed') : ''
  );
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const result = await signIn(email, password);
      if (result.error) {
        setError(result.error);
      } else {
        window.location.assign('/');
        return;
      }
    } catch {
      setError('Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-[var(--color-bg)] transition-colors duration-500 relative overflow-hidden">
      
      {/* Background Decoration */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[30vw] font-display font-bold opacity-[0.02] pointer-events-none select-none">
         PORTAL
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo & Header */}
        <div className="text-center mb-12">
          <Link href="/" className="inline-flex items-center gap-2 mb-8 group">
            <span className="nf-gradient-text font-display text-4xl font-bold tracking-tight transition-transform group-hover:scale-105 duration-300">
               NamtanFilm
            </span>
          </Link>
          <p className="text-overline text-accent font-bold uppercase tracking-[0.4em] mb-4">{t('memberAccess')}</p>
          <h2 className="text-3xl font-display text-primary leading-tight font-light">{t('welcomeBack')} <span className="italic">{t('welcomeBackHighlight')}</span></h2>
        </div>

        {/* Login Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-surface border border-theme/60 rounded-[2.5rem] p-10 md:p-12 shadow-2xl relative overflow-hidden group"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-nf-gradient opacity-20 group-hover:opacity-100 transition-opacity" />

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[9px] font-bold uppercase tracking-widest text-muted ml-4">{t('identifierLabel')}</label>
              <div className="relative group/input">
                 <User className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted group-focus-within/input:text-accent transition-colors" />
                 <input
                   type="text"
                   value={email}
                   onChange={(e) => setEmail(e.target.value)}
                   data-testid="auth-email-input"
                   className="w-full bg-panel border border-theme/40 rounded-2xl py-4 pl-12 pr-6 text-primary focus:outline-none focus:border-accent/40 transition-all font-body text-sm"
                   placeholder={t('identifierPlaceholder')}
                   autoComplete="username"
                   required
                   autoFocus
                 />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-bold uppercase tracking-widest text-muted ml-4">{t('passwordLabel')}</label>
              <div className="relative group/input">
                 <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted group-focus-within/input:text-accent transition-colors" />
                 <input
                   type="password"
                   value={password}
                   onChange={(e) => setPassword(e.target.value)}
                   data-testid="auth-password-input"
                   className="w-full bg-panel border border-theme/40 rounded-2xl py-4 pl-12 pr-6 text-primary focus:outline-none focus:border-accent/40 transition-all font-body text-sm"
                   placeholder="••••••••"
                   required
                 />
              </div>
            </div>

            {error && (
               <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-red-500 text-[10px] font-bold uppercase tracking-widest text-center py-2 bg-red-500/5 rounded-xl border border-red-500/10">
                 {error}
               </motion.p>
            )}

            <button
              type="submit"
              disabled={loading}
              data-testid="auth-submit-button"
              className="w-full py-5 bg-deep-dark text-white rounded-[2rem] font-bold uppercase text-[10px] tracking-[0.3em] hover:bg-accent hover:text-deep-dark transition-all duration-500 shadow-xl flex items-center justify-center gap-3 group/btn"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
                  {t('authenticate')}
                </>
              )}
            </button>
          </form>
        </motion.div>

        {/* Footer Actions */}
        <div className="mt-12 text-center space-y-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
            {t('noAccount')}{' '}
            <Link href="/auth/register" className="text-accent hover:underline ml-2">
              {t('joinMembership')}
            </Link>
          </p>
          <Link href="/" className="inline-flex items-center gap-2 text-muted hover:text-primary transition-all text-[10px] font-bold uppercase tracking-[0.3em] group">
            <ArrowLeft className="w-3 h-3 group-hover:-translate-x-1 transition-transform" />
            {t('backToPortal')}
          </Link>
        </div>
      </div>
    </main>
  );
}
