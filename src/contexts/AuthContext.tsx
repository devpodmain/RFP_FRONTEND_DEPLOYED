import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { User, Session } from '@supabase/supabase-js';
import { useFlowGuard } from './FlowGuardContext';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const flowGuard = useFlowGuard();

  // Smart session management - 1 hour idle timeout
  const IDLE_TIMEOUT = 60 * 60 * 1000; // 1 hour in milliseconds
  const PAYMENT_TIMEOUT = 2 * 60 * 60 * 1000; // 2 hours for payment flows
  const FORCE_REAUTH_TIME = 24 * 60 * 60 * 1000; // 24 hours absolute max

  // Persist last activity in localStorage for cross-tab sync
  const getLastActivity = (): number => {
    const stored = localStorage.getItem('lastActivityAt');
    return stored ? parseInt(stored) : Date.now();
  };

  const getSessionCreatedAt = (): number => {
    const stored = localStorage.getItem('sessionCreatedAt');
    return stored ? parseInt(stored) : Date.now();
  };

  const setLastActivity = (timestamp: number) => {
    localStorage.setItem('lastActivityAt', timestamp.toString());
  };

  const setSessionCreatedAt = (timestamp: number) => {
    localStorage.setItem('sessionCreatedAt', timestamp.toString());
  };

  const updateActivity = () => {
    const now = Date.now();
    setLastActivity(now);
  };

  // Pre-auth idle gate - clear expired sessions BEFORE Supabase initialization
  const clearExpiredSession = () => {
    const lastActivity = getLastActivity();
    const sessionCreatedAt = getSessionCreatedAt();
    const now = Date.now();
    const timeSinceLastActivity = now - lastActivity;
    const timeSinceSessionCreated = now - sessionCreatedAt;
    
    // Clear if idle for more than 1 hour OR session is older than 24 hours
    if (timeSinceLastActivity >= IDLE_TIMEOUT || timeSinceSessionCreated >= FORCE_REAUTH_TIME) {
      console.log('💤 Clearing expired session before auth initialization', {
        timeSinceLastActivity: Math.round(timeSinceLastActivity / 1000 / 60),
        timeSinceSessionCreated: Math.round(timeSinceSessionCreated / 1000 / 60 / 60)
      });
      
      // Clear all auth-related localStorage data
      localStorage.removeItem('access_token');
      localStorage.removeItem('user_id');
      localStorage.removeItem('authToken');
      localStorage.removeItem('userId');
      localStorage.removeItem('lastActivityAt');
      localStorage.removeItem('sessionCreatedAt');
      
      // Clear Supabase storage
      localStorage.removeItem('sb-evqfwrzxwwvfklrkakxh-auth-token');
      sessionStorage.removeItem('sb-evqfwrzxwwvfklrkakxh-auth-token');
      
      return true; // Session was expired and cleared
    }
    
    return false; // Session is still valid
  };

  // Smart activity tracking - meaningful interactions only
  useEffect(() => {
    const meaningfulEvents = [
      'click',       // User interactions
      'keydown',     // Typing (not keypress to reduce noise)
      'submit',      // Form submissions
      'focus',       // Focusing inputs
    ];
    
    const handleActivity = () => updateActivity();
    
    // Add event listeners
    meaningfulEvents.forEach(event => {
      document.addEventListener(event, handleActivity, { capture: true, passive: true });
    });

    // Track page visibility changes
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        updateActivity(); // Reset timer when user returns to tab
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      meaningfulEvents.forEach(event => {
        document.removeEventListener(event, handleActivity, true);
      });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Smart session timeout check
  useEffect(() => {
    if (!user) return;

    const checkSessionTimeout = () => {
      const lastActivity = getLastActivity();
      const sessionCreatedAt = getSessionCreatedAt();
      const now = Date.now();
      const timeSinceLastActivity = now - lastActivity;
      const timeSinceSessionCreated = now - sessionCreatedAt;
      
      // Force logout if session is older than 24 hours (absolute maximum)
      if (timeSinceSessionCreated >= FORCE_REAUTH_TIME) {
        console.log('💤 Session expired - 24 hour absolute maximum reached');
        signOut();
        return;
      }
      
      // Skip timeout if user is in an active RFP flow
      if (flowGuard.currentFlow === 'rfp') {
        console.log('🛡️ Session timeout suspended - RFP flow active');
        return;
      }
      
      // Extended timeout for payment flows
      if (flowGuard.currentFlow === 'payment') {
        if (timeSinceLastActivity >= PAYMENT_TIMEOUT) {
          console.log('💤 Session expired during payment flow');
          signOut();
        }
        return;
      }
      
      // Skip timeout if page is hidden (user switched tabs)
      if (document.visibilityState === 'hidden') {
        console.log('🛡️ Session timeout paused - page hidden');
        return;
      }
      
      // Normal idle timeout (1 hour)
      if (timeSinceLastActivity >= IDLE_TIMEOUT) {
        console.log('💤 Session expired due to inactivity');
        signOut();
      }
    };

    const interval = setInterval(checkSessionTimeout, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, [user, flowGuard.currentFlow]);

  useEffect(() => {
    // CRITICAL: Clear expired sessions BEFORE any Supabase initialization
    const wasExpired = clearExpiredSession();
    
    // Set up auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("🔐 Auth state change:", event, session ? "session exists" : "no session");
      
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.access_token) {
        localStorage.setItem('access_token', session.access_token);
        localStorage.setItem('user_id', session.user.id);
        localStorage.setItem('authToken', session.access_token); // Keep legacy token
        localStorage.setItem('userId', session.user.id); // Keep legacy user ID
        
        // Set session creation time if this is a new session
        if (event === 'SIGNED_IN' || !localStorage.getItem('sessionCreatedAt')) {
          setSessionCreatedAt(Date.now());
        }
        
        // Update activity on successful authentication
        updateActivity();
        
        // Create user record if it doesn't exist (for OAuth users)
        if (event === 'SIGNED_IN') {
          setTimeout(async () => {
            try {
              const { data: existingUser } = await supabase
                .from('users')
                .select('id')
                .eq('id', session.user.id)
                .single();
              
              if (!existingUser) {
                await supabase
                  .from('users')
                  .insert({
                    id: session.user.id,
                    email: session.user.email,
                    name: session.user.user_metadata?.full_name || session.user.user_metadata?.name
                  });
                console.log("🔐 User record created");
              }
            } catch (error) {
              console.log('🔐 User record handling:', error);
            }
          }, 0);
        }
      } else {
        // Clear all auth data
        localStorage.removeItem('access_token');
        localStorage.removeItem('user_id');
        localStorage.removeItem('authToken');
        localStorage.removeItem('userId');
        localStorage.removeItem('lastActivityAt');
        localStorage.removeItem('sessionCreatedAt');
      }
      
      // Only set loading to false after the initial check
      if (isLoading) {
        setIsLoading(false);
      }
    });

    // THEN check for existing session (only if not expired)
    const initializeAuth = async () => {
      if (wasExpired) {
        // Session was expired and cleared, don't try to restore
        console.log('🔐 Skipping session restoration - was expired');
        setIsLoading(false);
        return;
      }
      
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('🔐 Initial session error:', error);
        }
        
        // The onAuthStateChange listener will handle setting the state
        // We just need to ensure loading is false if no session
        if (!session && isLoading) {
          setIsLoading(false);
        }
      } catch (error) {
        console.error('🔐 Auth initialization error:', error);
        setIsLoading(false);
      }
    };

    initializeAuth();

    return () => subscription.unsubscribe();
  }, []); // Empty dependency array - only run once on mount

  const signOut = async () => {
    try {
      // Clear local storage first
      localStorage.removeItem('access_token');
      localStorage.removeItem('user_id');
      localStorage.removeItem('authToken');
      localStorage.removeItem('userId');
      localStorage.removeItem('lastActivityAt');
      localStorage.removeItem('sessionCreatedAt');
      
      // Sign out from Supabase
      await supabase.auth.signOut({ scope: 'global' });
      
      // Force page reload for clean state
      window.location.href = '/';
    } catch (error) {
      console.error('🔐 Sign out error:', error);
      // Force redirect even if signOut fails
      window.location.href = '/';
    }
  };

  const value = {
    user,
    session,
    isLoading,
    isAuthenticated: !!user,
    signOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};