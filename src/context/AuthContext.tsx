import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { User, UserPreferences } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (email: string, password: string, name?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updatePreferences: (prefs: Partial<UserPreferences>) => Promise<boolean>;
  trackInteraction: (type: 'telemetry_scan' | 'biometrics_analysis' | 'alert_triggered' | 'bookmark_item', itemId?: string) => Promise<void>;
  clearError: () => void;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  isAuthModalOpen: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'apacheid_auth_token';
const USER_KEY = 'apacheid_auth_user';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(() => {
    const cached = localStorage.getItem(USER_KEY);
    try {
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setError(null);
  };
  const clearError = () => setError(null);

  // Validate and synchronize session on initial load
  useEffect(() => {
    let isMounted = true;
    const verifySession = async () => {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (!storedToken) {
        if (isMounted) setIsLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${storedToken}`
          }
        });

        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.user) {
            setUser(data.user);
            localStorage.setItem(USER_KEY, JSON.stringify(data.user));
          }
        } else {
          // Token expired or invalid
          if (isMounted) {
            setToken(null);
            setUser(null);
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);
          }
        }
      } catch (err) {
        console.warn('Could not verify token with server:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    verifySession();
    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Credenciales inválidas');
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      closeAuthModal();
      return true;
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión');
      return false;
    }
  };

  const signup = async (email: string, password: string, name?: string): Promise<boolean> => {
    setError(null);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Error al registrar usuario');
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      closeAuthModal();
      return true;
    } catch (err: any) {
      setError(err.message || 'Error en el registro');
      return false;
    }
  };

  const logout = async () => {
    try {
      if (token) {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch (err) {
      console.warn('Logout notification error:', err);
    } finally {
      setToken(null);
      setUser(null);
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  };

  const updatePreferences = async (newPrefs: Partial<UserPreferences>): Promise<boolean> => {
    if (!token || !user) {
      // Allow guest user preference caching
      if (user) {
        const updated = {
          ...user,
          preferences: { ...user.preferences, ...newPrefs }
        };
        setUser(updated);
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
      }
      return true;
    }

    try {
      const res = await fetch('/api/auth/preferences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ preferences: newPrefs })
      });

      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setUser(data.user);
          localStorage.setItem(USER_KEY, JSON.stringify(data.user));
          return true;
        }
      }
      return false;
    } catch (err) {
      console.error('Failed to update preferences:', err);
      return false;
    }
  };

  const trackInteraction = useCallback(
    async (
      type: 'telemetry_scan' | 'biometrics_analysis' | 'alert_triggered' | 'bookmark_item',
      itemId?: string
    ) => {
      // Update local state optimistically
      setUser((prev) => {
        if (!prev) return prev;
        const interactions = { ...prev.interactions };
        if (type === 'telemetry_scan') interactions.telemetryScans += 1;
        if (type === 'biometrics_analysis') interactions.biometricsAnalyses += 1;
        if (type === 'alert_triggered') interactions.alertsTriggered += 1;
        if (type === 'bookmark_item' && itemId) {
          interactions.bookmarkedItems = interactions.bookmarkedItems.includes(itemId)
            ? interactions.bookmarkedItems.filter((id) => id !== itemId)
            : [...interactions.bookmarkedItems, itemId];
        }
        interactions.lastActiveAt = new Date().toISOString();
        const updated = { ...prev, interactions };
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
        return updated;
      });

      if (token) {
        try {
          const res = await fetch('/api/auth/track-interaction', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ type, itemId })
          });
          if (res.ok) {
            const data = await res.json();
            if (data.user) {
              setUser(data.user);
              localStorage.setItem(USER_KEY, JSON.stringify(data.user));
            }
          }
        } catch (err) {
          console.warn('Failed to sync interaction with server:', err);
        }
      }
    },
    [token]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        error,
        login,
        signup,
        logout,
        updatePreferences,
        trackInteraction,
        clearError,
        openAuthModal,
        closeAuthModal,
        isAuthModalOpen
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
