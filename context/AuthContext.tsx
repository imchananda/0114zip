'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { createSupabaseBrowser } from '@/lib/supabase';
import { PUBLIC_USER_COLUMNS } from '@/lib/dal/users';
import type { AuthChangeEvent, Session, Subscription, User } from '@supabase/supabase-js';

interface UserProfile {
  id: string;
  email?: string | null;
  username: string | null;
  display_name: string;
  avatar_url: string | null;
  banner_url: string | null;
  role: string;
  points: number;
  level: number;
  badges: string[];
  bio: string | null;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  signIn: (identifier: string, password: string) => Promise<{ error: string | null }>;
  signUp: (username: string, password: string, displayName: string, turnstileToken?: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createSupabaseBrowser();

  const fetchProfile = async (userId: string, retries = 3, delay = 1000) => {
    try {
      const { data, error } = await supabase
        .from('users')
        .select(PUBLIC_USER_COLUMNS)
        .eq('id', userId)
        .single();
      
      if (error) {
        // Handle transient connection errors (e.g., Supabase instance waking up or proxy timeouts)
        // "Lock broken by another request with the 'steal' option" is a benign IndexedDB lock
        // race condition from concurrent Supabase clients — it resolves automatically on retry.
        const isTransientError = 
          error.message.includes('upstream connect error') || 
          error.message.includes('timeout') || 
          error.message.includes('steal') ||         // "Lock broken by another request with the 'steal' option"
          error.message.includes('Lock broken') ||   // same Supabase IndexedDB lock race
          error.message.includes('AbortError') ||
          error.code === '503' ||
          error.code === '502' ||
          error.code === '504';

        if (retries > 0 && isTransientError) {
          console.warn(`[AuthContext] Transient error fetching profile. Retrying in ${delay}ms... (${retries} retries left). Error: ${error.message}`);
          await new Promise(resolve => setTimeout(resolve, delay));
          // Exponential backoff
          return fetchProfile(userId, retries - 1, delay * 1.5);
        }

        // Lock-related errors are noisy but non-fatal — demote to warn when retries exhausted
        if (isTransientError) {
          console.warn('[AuthContext] Transient error exhausted retries (non-fatal):', error.message);
          return;
        }
        
        console.error('Failed to fetch user profile:', error.message);
        return;
      }

      
      if (data) setProfile(data as UserProfile);
    } catch (err: unknown) {
      if (retries > 0) {
        console.warn(`[AuthContext] Exception fetching profile. Retrying in ${delay}ms... (${retries} retries left).`, err);
        await new Promise(resolve => setTimeout(resolve, delay));
        return fetchProfile(userId, retries - 1, delay * 1.5);
      }
      console.error('Failed to fetch user profile:', err instanceof Error ? err.message : err);
    }
  };

  useEffect(() => {
    let isMounted = true;
    let subscription: Subscription | null = null;

    const initialize = async () => {
      try {
        const { data: { user: verifiedUser }, error: getUserError } = await supabase.auth.getUser();
        if (!isMounted) return;

        // Handle stale/revoked refresh token gracefully — clear session and treat as logged-out
        if (getUserError) {
          const isStaleToken =
            getUserError.message?.includes('Refresh Token Not Found') ||
            getUserError.message?.includes('Invalid Refresh Token') ||
            getUserError.message?.includes('refresh_token_not_found') ||
            getUserError.status === 400 ||
            getUserError.status === 401;

          if (isStaleToken) {
            console.warn('[AuthContext] Stale session detected — clearing and signing out.');
            await supabase.auth.signOut();
            if (isMounted) {
              setUser(null);
              setProfile(null);
              setLoading(false);
            }
            return;
          }
          // Non-stale error — log and continue as anonymous
          console.error('[AuthContext] getUser error:', getUserError.message);
        }

        setUser(verifiedUser ?? null);
        if (verifiedUser) {
          await fetchProfile(verifiedUser.id);
        }
        if (isMounted) setLoading(false);

        // Subscribe only AFTER initial fetch to prevent concurrent lock stealing
        const { data } = supabase.auth.onAuthStateChange(async (event: AuthChangeEvent, session: Session | null) => {
          if (!isMounted || event === 'INITIAL_SESSION') return;

          // TOKEN_REFRESH_FAILED and SIGNED_OUT → clear state
          if (event === 'TOKEN_REFRESHED' && !session) {
            console.warn('[AuthContext] Token refresh returned no session — clearing state.');
            await supabase.auth.signOut();
            if (isMounted) { setUser(null); setProfile(null); }
            return;
          }

          if (event === 'SIGNED_OUT') {
            if (isMounted) { setUser(null); setProfile(null); }
            return;
          }

          setUser(session?.user ?? null);
          if (session?.user) {
            await fetchProfile(session.user.id);
          } else {
            setProfile(null);
          }
        });
        subscription = data.subscription;
      } catch (err) {
        console.error('[AuthContext] Initialization error:', err);
        if (isMounted) setLoading(false);
      }
    };

    initialize();

    return () => {
      isMounted = false;
      if (subscription) subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = async (identifier: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
        signal: AbortSignal.timeout(10000),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        session?: { access_token: string; refresh_token: string } | null;
      };
      if (!res.ok) {
        return { error: data.error || 'Invalid username or password' };
      }

      if (data.session?.access_token && data.session?.refresh_token) {
        const sessionPromise = supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
        const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500));
        const resSession = await Promise.race([sessionPromise, timeoutPromise]);
        if (resSession && 'data' in resSession && resSession.data.user) {
          setUser(resSession.data.user);
          void fetchProfile(resSession.data.user.id);
        }
      }
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Login failed. Please try again.' };
    }
  };

  const signUp = async (
    username: string,
    password: string,
    displayName: string,
    turnstileToken?: string
  ) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, displayName, turnstileToken }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { error: (data as { error?: string }).error || 'Registration failed' };
    }
    // Automatically sign in after successful registration
    return signIn(username, password);
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id);
  };

  const isSuperAdmin = profile?.role === 'admin';
  const isAdmin = profile?.role === 'admin' || profile?.role === 'moderator';

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, isSuperAdmin, signIn, signUp, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
