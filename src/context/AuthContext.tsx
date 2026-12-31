import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { User, UserPreferences, UserInteractions, RegisteredAnimal } from '../types';
import {
  signInWithGooglePopup,
  signOutFirebase
} from '../firebase';
import { apiUrl } from '../config/api';

export interface AuthContextType {
  user: User;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<boolean>;
  signup: (
    email: string,
    password?: string,
    name?: string,
    identificationNumber?: string,
    birthDate?: string
  ) => Promise<boolean>;
  loginWithGoogle: () => Promise<boolean>;
  linkGoogleAccount: () => Promise<boolean>;
  unlinkGoogleAccount: () => Promise<boolean>;
  sendPhoneCode: (phoneNumber: string) => Promise<{ success: boolean; message?: string; code?: string; error?: string }>;
  verifyPhoneCode: (phoneNumber: string, code: string, name?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updatePreferences: (prefs: Partial<UserPreferences>) => Promise<boolean>;
  trackInteraction: (
    type:
      | 'telemetry_scan'
      | 'biometrics_analysis'
      | 'alert_triggered'
      | 'bookmark_item'
      | 'view_recommendation'
      | 'reset_interactions',
    itemId?: string
  ) => Promise<void>;
  clearError: () => void;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  isAuthModalOpen: boolean;
  // Pet ownership & Security API Key features
  registeredAnimals: RegisteredAnimal[];
  isLoadingAnimals: boolean;
  fetchRegisteredAnimals: () => Promise<void>;
  registerAnimalOwnership: (payload: {
    name: string;
    photoUrl: string;
    breed: string;
    isMixedBreed?: boolean;
    visualDnaHash?: string;
    lineageSummary?: string;
    lineageBreakdown?: any[];
    uniqueMarks?: string[];
    notes?: string;
    age?: string;
    weight?: string;
    vaccines?: string;
    microchipId?: string;
  }) => Promise<RegisteredAnimal>;
  updateRegisteredAnimal: (
    animalId: string,
    updates: {
      name?: string;
      photoUrl?: string;
      age?: string;
      weight?: string;
      vaccines?: string;
      notes?: string;
      microchipId?: string;
    }
  ) => Promise<RegisteredAnimal | null>;
  deleteRegisteredAnimal: (animalId: string) => Promise<boolean>;
  regenerateApiKey: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'apacheid_auth_token';
const USER_KEY = 'apacheid_auth_user';
const GUEST_KEY = 'apacheid_guest_user';
const GUEST_ANIMALS_KEY = 'apacheid_guest_animals';

export const DEFAULT_GUEST_USER: User = {
  id: 'guest_operator',
  email: 'invitado@apacheid.app',
  name: 'Invitado',
  createdAt: new Date().toISOString(),
  role: 'Dueño de mascota',
  apiKey: 'apid_guest_nexus_local_session',
  preferences: {
    primaryInterest: 'canine',
    categories: ['biometria', 'inercial'],
    alertSensitivity: 'standard',
    telemetryMode: 'balanced'
  },
  interactions: {
    telemetryScans: 0,
    biometricsAnalyses: 0,
    alertsTriggered: 0,
    viewedRecommendations: [],
    bookmarkedItems: [],
    lastActiveAt: new Date().toISOString()
  }
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User>(() => {
    const cachedToken = localStorage.getItem(TOKEN_KEY);
    if (cachedToken) {
      const cached = localStorage.getItem(USER_KEY);
      try {
        if (cached) return JSON.parse(cached);
      } catch {
        // Fallback
      }
    }
    const guestCached = localStorage.getItem(GUEST_KEY);
    try {
      if (guestCached) return JSON.parse(guestCached);
    } catch {
      // Fallback
    }
    return DEFAULT_GUEST_USER;
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [registeredAnimals, setRegisteredAnimals] = useState<RegisteredAnimal[]>([]);
  const [isLoadingAnimals, setIsLoadingAnimals] = useState<boolean>(false);

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
    setError(null);
  };
  const clearError = () => setError(null);

  // Fetch registered animals for the user or local guest store
  const fetchRegisteredAnimals = useCallback(async () => {
    setIsLoadingAnimals(true);
    const activeToken = localStorage.getItem(TOKEN_KEY);
    if (activeToken) {
      try {
        const res = await fetch(apiUrl('/api/animals/my-animals'), {
          headers: { Authorization: `Bearer ${activeToken}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (data.animals) {
            setRegisteredAnimals(data.animals);
            return;
          }
        }
      } catch (err) {
        console.warn('Failed to fetch registered animals from server:', err);
      } finally {
        setIsLoadingAnimals(false);
      }
    }

    // Fallback: guest local storage
    try {
      const guestAnimals = localStorage.getItem(GUEST_ANIMALS_KEY);
      if (guestAnimals) {
        setRegisteredAnimals(JSON.parse(guestAnimals));
      } else {
        setRegisteredAnimals([]);
      }
    } catch {
      setRegisteredAnimals([]);
    } finally {
      setIsLoadingAnimals(false);
    }
  }, []);

  // Validate and synchronize session on initial load
  useEffect(() => {
    let isMounted = true;
    const verifySession = async () => {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      if (!storedToken) {
        if (isMounted) {
          setIsLoading(false);
          fetchRegisteredAnimals();
        }
        return;
      }

      try {
        const res = await fetch(apiUrl('/api/auth/me'), {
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
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);
            const guestCached = localStorage.getItem(GUEST_KEY);
            try {
              setUser(guestCached ? JSON.parse(guestCached) : DEFAULT_GUEST_USER);
            } catch {
              setUser(DEFAULT_GUEST_USER);
            }
          }
        }
      } catch (err) {
        console.warn('Could not verify token with server:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
          fetchRegisteredAnimals();
        }
      }
    };

    verifySession();
    return () => {
      isMounted = false;
    };
  }, [fetchRegisteredAnimals]);

  const login = async (email: string, password: string): Promise<boolean> => {
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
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

      // Trigger animal fetch for newly logged in user
      setTimeout(() => {
        fetchRegisteredAnimals();
      }, 50);

      return true;
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión');
      return false;
    }
  };

  const signup = async (
    email: string,
    password?: string,
    name?: string,
    identificationNumber?: string,
    birthDate?: string
  ): Promise<boolean> => {
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/auth/signup'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, identificationNumber, birthDate })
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

      setTimeout(() => {
        fetchRegisteredAnimals();
      }, 50);

      return true;
    } catch (err: any) {
      setError(err.message || 'Error en el registro');
      return false;
    }
  };

  const mapFirebaseAuthError = (err: any, fallback: string): string => {
    const code = err?.code || '';
    if (code === 'auth/popup-closed-by-user') {
      return 'Se cerró la ventana de Google antes de completar el inicio de sesión.';
    }
    if (code === 'auth/popup-blocked') {
      return 'El navegador bloqueó la ventana emergente de Google. Habilita las ventanas emergentes e intenta de nuevo.';
    }
    if (code === 'auth/cancelled-popup-request') {
      return 'Solicitud de inicio de sesión cancelada. Intenta nuevamente.';
    }
    if (code === 'auth/unauthorized-domain') {
      return 'Dominio aún no autorizado en Firebase Auth. Verifica la configuración del dominio.';
    }
    if (code === 'auth/network-request-failed') {
      return 'Error de conexión de red al contactar con Google.';
    }
    return err?.message || fallback;
  };

  const loginWithGoogle = async (): Promise<boolean> => {
    setError(null);
    try {
      const { idToken } = await signInWithGooglePopup();

      const res = await fetch(apiUrl('/api/auth/google'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Error al autenticar con Cuenta de Google');
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      closeAuthModal();

      setTimeout(() => {
        fetchRegisteredAnimals();
      }, 50);

      return true;
    } catch (err: any) {
      setError(mapFirebaseAuthError(err, 'Error al iniciar sesión con Google'));
      return false;
    }
  };

  const linkGoogleAccount = async (): Promise<boolean> => {
    if (!token) {
      openAuthModal();
      return false;
    }
    setError(null);
    try {
      const { idToken } = await signInWithGooglePopup();

      const res = await fetch(apiUrl('/api/user/link-google'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ idToken })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Error al vincular cuenta de Google');
      }

      setUser(data.user);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      return true;
    } catch (err: any) {
      setError(mapFirebaseAuthError(err, 'Error al asociar cuenta de Google'));
      return false;
    }
  };

  const unlinkGoogleAccount = async (): Promise<boolean> => {
    if (!token) return false;
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/user/unlink-google'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Error al desvincular cuenta de Google');
      }

      setUser(data.user);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      return true;
    } catch (err: any) {
      setError(err.message || 'Error al desvincular cuenta de Google');
      return false;
    }
  };

  const sendPhoneCode = async (
    phoneNumber: string
  ): Promise<{ success: boolean; message?: string; code?: string; error?: string }> => {
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/auth/phone/send-code'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Error al enviar código SMS');
      }

      return {
        success: true,
        message: data.message,
        code: data.code
      };
    } catch (err: any) {
      const msg = err.message || 'Error al solicitar código SMS';
      setError(msg);
      return { success: false, error: msg };
    }
  };

  const verifyPhoneCode = async (
    phoneNumber: string,
    code: string,
    name?: string
  ): Promise<boolean> => {
    setError(null);
    try {
      const res = await fetch(apiUrl('/api/auth/phone/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber, code, name })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Código incorrecto o expirado');
      }

      setToken(data.token);
      setUser(data.user);
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));
      closeAuthModal();

      setTimeout(() => {
        fetchRegisteredAnimals();
      }, 50);

      return true;
    } catch (err: any) {
      setError(err.message || 'Error al verificar número de teléfono');
      return false;
    }
  };

  const logout = async () => {
    try {
      if (token) {
        await fetch(apiUrl('/api/auth/logout'), {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      await signOutFirebase().catch(() => {});
    } catch (err) {
      console.warn('Logout notification error:', err);
    } finally {
      setToken(null);
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      const guestCached = localStorage.getItem(GUEST_KEY);
      try {
        setUser(guestCached ? JSON.parse(guestCached) : DEFAULT_GUEST_USER);
      } catch {
        setUser(DEFAULT_GUEST_USER);
      }
      setRegisteredAnimals([]);
    }
  };

  const regenerateApiKey = async (): Promise<string | null> => {
    if (!token) return null;
    try {
      const res = await fetch(apiUrl('/api/user/regenerate-api-key'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data.apiKey) {
          setUser((prev) => {
            const updated = { ...prev, apiKey: data.apiKey };
            localStorage.setItem(USER_KEY, JSON.stringify(updated));
            return updated;
          });
          return data.apiKey;
        }
      }
    } catch (err) {
      console.error('Error regenerating API key:', err);
    }
    return null;
  };

  const registerAnimalOwnership = async (payload: {
    name: string;
    photoUrl: string;
    breed: string;
    isMixedBreed?: boolean;
    visualDnaHash?: string;
    lineageSummary?: string;
    lineageBreakdown?: any[];
    uniqueMarks?: string[];
    notes?: string;
    age?: string;
    weight?: string;
    vaccines?: string;
    microchipId?: string;
  }): Promise<RegisteredAnimal> => {
    if (!token) {
      openAuthModal();
      throw new Error('Iniciá sesión para guardar la ficha de tu mascota.');
    }

    const res = await fetch(apiUrl('/api/animals/register'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'No se pudo guardar la ficha de tu mascota.');
    }

    const newAnimal = data.animal as RegisteredAnimal;
    setRegisteredAnimals((prev) => [newAnimal, ...prev]);
    return newAnimal;
  };

  const updateRegisteredAnimal = async (
    animalId: string,
    updates: {
      name?: string;
      photoUrl?: string;
      age?: string;
      weight?: string;
      vaccines?: string;
      notes?: string;
      microchipId?: string;
    }
  ): Promise<RegisteredAnimal | null> => {
    if (token) {
      const res = await fetch(apiUrl(`/api/animals/${animalId}`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'No se pudieron guardar los cambios.');
      }
      const updatedAnimal = data.animal as RegisteredAnimal;
      setRegisteredAnimals((prev) => prev.map((a) => (a.id === animalId ? updatedAnimal : a)));
      return updatedAnimal;
    }

    let result: RegisteredAnimal | null = null;
    setRegisteredAnimals((prev) => {
      const next = prev.map((a) => {
        if (a.id !== animalId) return a;
        const merged: RegisteredAnimal = {
          ...a,
          ...(updates.name !== undefined && updates.name.trim() ? { name: updates.name.trim() } : {}),
          ...(updates.photoUrl !== undefined && updates.photoUrl.trim() ? { photoUrl: updates.photoUrl.trim() } : {}),
          age: updates.age !== undefined ? updates.age.trim() || undefined : a.age,
          weight: updates.weight !== undefined ? updates.weight.trim() || undefined : a.weight,
          vaccines: updates.vaccines !== undefined ? updates.vaccines.trim() || undefined : a.vaccines,
          notes: updates.notes !== undefined ? updates.notes.trim() || undefined : a.notes,
          microchipId: updates.microchipId !== undefined ? updates.microchipId.trim() || undefined : a.microchipId
        };
        result = merged;
        return merged;
      });
      try {
        localStorage.setItem(GUEST_ANIMALS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    return result;
  };

  const deleteRegisteredAnimal = async (animalId: string): Promise<boolean> => {
    if (token) {
      try {
        const res = await fetch(apiUrl(`/api/animals/${animalId}`), {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          setRegisteredAnimals((prev) => prev.filter((a) => a.id !== animalId));
          return true;
        }
      } catch (err) {
        console.error('Failed to delete animal registration on server:', err);
      }
    }

    // Remove locally
    setRegisteredAnimals((prev) => {
      const filtered = prev.filter((a) => a.id !== animalId);
      localStorage.setItem(GUEST_ANIMALS_KEY, JSON.stringify(filtered));
      return filtered;
    });
    return true;
  };

  const updatePreferences = async (newPrefs: Partial<UserPreferences>): Promise<boolean> => {
    setUser((prev) => {
      const updated: User = {
        ...prev,
        preferences: { ...prev.preferences, ...newPrefs }
      };
      if (token) {
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
      } else {
        localStorage.setItem(GUEST_KEY, JSON.stringify(updated));
      }
      return updated;
    });

    if (token) {
      try {
        const res = await fetch(apiUrl('/api/auth/preferences'), {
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
      } catch (err) {
        console.error('Failed to sync preferences with server:', err);
      }
    }
    return true;
  };

  const trackInteraction = useCallback(
    async (
      type:
        | 'telemetry_scan'
        | 'biometrics_analysis'
        | 'alert_triggered'
        | 'bookmark_item'
        | 'view_recommendation'
        | 'reset_interactions',
      itemId?: string
    ) => {
      setUser((prev) => {
        const interactions: UserInteractions = { ...prev.interactions };
        if (type === 'telemetry_scan') {
          interactions.telemetryScans = (interactions.telemetryScans || 0) + 1;
        } else if (type === 'biometrics_analysis') {
          interactions.biometricsAnalyses = (interactions.biometricsAnalyses || 0) + 1;
        } else if (type === 'alert_triggered') {
          interactions.alertsTriggered = (interactions.alertsTriggered || 0) + 1;
        } else if (type === 'bookmark_item' && itemId) {
          if (!interactions.bookmarkedItems) interactions.bookmarkedItems = [];
          interactions.bookmarkedItems = interactions.bookmarkedItems.includes(itemId)
            ? interactions.bookmarkedItems.filter((id) => id !== itemId)
            : [...interactions.bookmarkedItems, itemId];
        } else if (type === 'view_recommendation' && itemId) {
          if (!interactions.viewedRecommendations) interactions.viewedRecommendations = [];
          if (!interactions.viewedRecommendations.includes(itemId)) {
            interactions.viewedRecommendations = [...interactions.viewedRecommendations, itemId];
          }
        } else if (type === 'reset_interactions') {
          interactions.telemetryScans = 0;
          interactions.biometricsAnalyses = 0;
          interactions.alertsTriggered = 0;
          interactions.bookmarkedItems = [];
          interactions.viewedRecommendations = [];
        }

        interactions.lastActiveAt = new Date().toISOString();
        const updated: User = { ...prev, interactions };

        if (token) {
          localStorage.setItem(USER_KEY, JSON.stringify(updated));
        } else {
          localStorage.setItem(GUEST_KEY, JSON.stringify(updated));
        }
        return updated;
      });

      if (token) {
        try {
          const res = await fetch(apiUrl('/api/auth/track-interaction'), {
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
        isAuthenticated: !!token,
        isLoading,
        error,
        login,
        signup,
        loginWithGoogle,
        linkGoogleAccount,
        unlinkGoogleAccount,
        sendPhoneCode,
        verifyPhoneCode,
        logout,
        updatePreferences,
        trackInteraction,
        clearError,
        openAuthModal,
        closeAuthModal,
        isAuthModalOpen,
        registeredAnimals,
        isLoadingAnimals,
        fetchRegisteredAnimals,
        registerAnimalOwnership,
        updateRegisteredAnimal,
        deleteRegisteredAnimal,
        regenerateApiKey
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
