import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { resolveAuthRoles } from '@/lib/authRoles';

interface SignUpMetadata {
  fullName?: string;
  phone?: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, metadata?: SignUpMetadata) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isStaff, setIsStaff] = useState(false);

  useEffect(() => {
    let active = true;
    let revision = 0;

    const applySession = async (nextSession: Session | null) => {
      const currentRevision = ++revision;
      setLoading(true);
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      setIsAdmin(false);
      setIsStaff(false);

      try {
        if (nextSession?.user) {
          const roles = await resolveAuthRoles(async (role) => {
            const { data, error } = await supabase.rpc('has_role', {
              _user_id: nextSession.user.id,
              _role: role,
            });
            if (error) throw error;
            return data === true;
          });
          if (!active || currentRevision !== revision) return;
          setIsAdmin(roles.isAdmin);
          setIsStaff(roles.isStaff);
        }
      } catch (error) {
        console.error('Error checking roles:', error);
      } finally {
        if (active && currentRevision === revision) setLoading(false);
      }
    };

    // Defer work outside the auth callback to avoid holding the auth lock.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        // Prevent protected pages from acting on stale roles immediately.
        ++revision;
        setLoading(true);
        setTimeout(() => {
          if (active) void applySession(nextSession);
        }, 0);
      }
    );

    const initialRevision = revision;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (active && revision === initialRevision) void applySession(session);
    }).catch((error) => {
      console.error('Error loading session:', error);
      if (active && revision === initialRevision) void applySession(null);
    });

    return () => {
      active = false;
      ++revision;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const signUp = async (email: string, password: string, metadata?: SignUpMetadata) => {
    const redirectUrl = `${window.location.origin}/`;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: metadata ? {
          full_name: metadata.fullName,
          phone: metadata.phone,
        } : undefined,
      },
    });
    return { error };
  };

  const signOut = async () => {
    try {
      // Clear local state first to ensure UI updates immediately
      setIsAdmin(false);
      setIsStaff(false);
      setUser(null);
      setSession(null);
      
      // Then attempt server-side logout (may fail if session already expired)
      await supabase.auth.signOut();
    } catch (error) {
      // Session may already be expired, which is fine
      console.log('Sign out completed (session may have already expired)');
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, isAdmin, isStaff, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
