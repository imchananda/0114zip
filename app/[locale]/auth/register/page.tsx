'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useRouter } from '@/i18n/routing';
import { useAuth } from '@/context/AuthContext';
import { useTranslations } from 'next-intl';
import { ArrowLeft, AtSign, Lock, User, UserPlus, PartyPopper, ShieldCheck } from 'lucide-react';
import { TurnstileWidget } from '@/components/auth/TurnstileWidget';

export default function RegisterPage() {
  const t = useTranslations('auth');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(username.trim())) {
      setError(t('usernameInvalid'));
      return;
    }
    if (password.length < 6) {
      setError(t('passwordMinError'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('passwordMismatch'));
      return;
    }
    setLoading(true);
    setError('');

    try {
      const result = await signUp(username.trim(), password, displayName.trim(), turnstileToken);
      if (result.error) {
        setError(result.error);
      } else {
        setSuccess(true);
        setTimeout(() => {
          router.push('/');
          router.refresh();
        }, 2500);
      }
    } catch {
      setError('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-[var(--color-bg)]">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-surface border border-theme/60 p-16 rounded-[3rem] text-center max-w-sm shadow-2xl relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-nf-gradient" />
          <div className="w-24 h-24 bg-panel rounded-full flex items-center justify-center mx-auto mb-10">
             <PartyPopper className="w-10 h-10 text-accent" />
          </div>
          <h2 className="text-3xl font-display text-primary mb-4 font-light">{t('welcomeHome')} <span className="italic">{t('welcomeHomeHighlight')}</span></h2>
          <p className="text-muted text-sm leading-relaxed mb-10">{t('membershipEstablished')}</p>
          <div className="flex flex-col items-center gap-3">
             <div className="w-6 h-6 rounded-full border-2 border-theme border-t-accent animate-spin" />
             <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-muted opacity-40">{t('redirecting')}</p>
          </div>
        </motion.div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-[var(--color-bg)] transition-colors duration-500 relative overflow-hidden">
      
      {/* Background Decoration */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[30vw] font-display font-bold opacity-[0.02] pointer-events-none select-none">
         JOIN
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo & Header */}
        <div className="text-center mb-12">
          <Link href="/" className="inline-flex items-center gap-2 mb-8 group">
            <span className="nf-gradient-text font-display text-4xl font-bold tracking-tight transition-transform group-hover:scale-105 duration-300">
               NamtanFilm
            </span>
          </Link>
          <p className="text-overline text-accent font-bold uppercase tracking-[0.4em] mb-4">{t('membership')}</p>
          <h2 className="text-3xl font-display text-primary leading-tight font-light">{t('createIdentity')} <span className="italic">{t('createIdentityHighlight')}</span></h2>
        </div>

        {/* Register Card */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-surface border border-theme/60 rounded-[2.5rem] p-10 md:p-12 shadow-2xl relative overflow-hidden group"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-nf-gradient opacity-20 group-hover:opacity-100 transition-opacity" />

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[9px] font-bold uppercase tracking-widest text-muted ml-4">{t('displayNameLabel')}</label>
              <div className="relative group/input">
                 <User className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted group-focus-within/input:text-accent transition-colors" />
                 <input
                   type="text"
                   value={displayName}
                   onChange={(e) => setDisplayName(e.target.value)}
                   className="w-full bg-panel border border-theme/40 rounded-2xl py-4 pl-12 pr-6 text-primary focus:outline-none focus:border-accent/40 transition-all font-body text-sm"
                   placeholder={t('displayNamePlaceholder')}
                   required
                   autoFocus
                 />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-bold uppercase tracking-widest text-muted ml-4">{t('usernameLabel')}</label>
              <div className="relative group/input">
                 <AtSign className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted group-focus-within/input:text-accent transition-colors" />
                 <input
                   type="text"
                   value={username}
                   onChange={(e) => setUsername(e.target.value)}
                   className="w-full bg-panel border border-theme/40 rounded-2xl py-4 pl-12 pr-6 text-primary focus:outline-none focus:border-accent/40 transition-all font-body text-sm"
                   placeholder={t('usernamePlaceholder')}
                   pattern="^[a-zA-Z0-9_]{3,24}$"
                   autoComplete="username"
                   required
                 />
              </div>
              <p className="text-[9px] text-muted/50 ml-4 flex items-center gap-1.5">
                <ShieldCheck className="w-3 h-3" /> {t('usernameHint')}
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-bold uppercase tracking-widest text-muted ml-4">{t('passwordLabel')}</label>
              <div className="relative group/input">
                 <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted group-focus-within/input:text-accent transition-colors" />
                 <input
                   type="password"
                   value={password}
                   onChange={(e) => setPassword(e.target.value)}
                   className="w-full bg-panel border border-theme/40 rounded-2xl py-4 pl-12 pr-6 text-primary focus:outline-none focus:border-accent/40 transition-all font-body text-sm"
                   placeholder={t('passwordHint')}
                   required
                   minLength={6}
                 />
              </div>
              <p className="text-[9px] text-muted/50 ml-4 flex items-center gap-1.5">
                <ShieldCheck className="w-3 h-3" /> {t('passwordHint')}
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-[9px] font-bold uppercase tracking-widest text-muted ml-4">{t('confirmPasswordLabel')}</label>
              <div className="relative group/input">
                 <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted group-focus-within/input:text-accent transition-colors" />
                 <input
                   type="password"
                   value={confirmPassword}
                   onChange={(e) => setConfirmPassword(e.target.value)}
                   className="w-full bg-panel border border-theme/40 rounded-2xl py-4 pl-12 pr-6 text-primary focus:outline-none focus:border-accent/40 transition-all font-body text-sm"
                   placeholder={t('confirmPasswordPlaceholder')}
                   required
                   minLength={6}
                 />
              </div>
            </div>

            <TurnstileWidget
              onVerify={(token) => setTurnstileToken(token)}
              onExpire={() => setTurnstileToken('')}
            />

            {error && (
               <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-red-500 text-[10px] font-bold uppercase tracking-widest text-center py-2 bg-red-500/5 rounded-xl border border-red-500/10">
                 {error}
               </motion.p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-5 bg-deep-dark text-white rounded-[2rem] font-bold uppercase text-[10px] tracking-[0.3em] hover:bg-accent hover:text-deep-dark transition-all duration-500 shadow-xl flex items-center justify-center gap-3 group/btn"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <UserPlus className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
                  {t('establishMembership')}
                </>
              )}
            </button>
          </form>
        </motion.div>

        {/* Footer Actions */}
        <div className="mt-12 text-center space-y-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
            {t('alreadyMember')}{' '}
            <Link href="/auth/login" className="text-accent hover:underline ml-2">
              {t('accessAccount')}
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
