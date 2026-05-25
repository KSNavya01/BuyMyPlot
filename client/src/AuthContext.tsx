import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { saveSavedPropertyIds } from './services/api';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  userType: 'buyer' | 'seller';
  phone?: string;
  photoUrl?: string;
  savedPropertyIds?: string[];
}

export interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (emailOrPhone: string, password: string, expectedUserType?: 'buyer' | 'seller') => Promise<void>;
  signup: (email: string, password: string, name: string, userType: 'buyer' | 'seller', phone?: string) => Promise<void>;
  logout: () => void;
  forgotPassword: (email: string) => Promise<string>;
  resetPassword: (token: string, password: string) => Promise<void>;
  updateProfile: (updates: Partial<Pick<AuthUser, 'name' | 'photoUrl' | 'phone'>>) => Promise<void>;
  toggleFavorite: (propertyId: string) => Promise<void>;
  isFavorite: (propertyId: string) => boolean;
  savedCount: number;
  isLoading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE_URL = 'http://localhost:5000/api/auth';
const LOCAL_USERS_KEY = 'byMyPlotLocalUsers';
const useLocalAuth = true;
const LOCAL_AUTH_STORE_VERSION_KEY = 'byMyPlotAuthStoreVersion';
const CURRENT_AUTH_STORE_VERSION = '2026-05-fresh-reset-v3';
const SHARED_STORAGE_COOKIE_DAYS = 30;

const normalizeEmail = (email: string): string => email.trim().toLowerCase();
const normalizePhone = (phone: string): string => phone.replace(/\D/g, '');

const normalizeUserType = (value?: unknown): 'buyer' | 'seller' | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === 'seller') return 'seller';
  if (normalized === 'buyer') return 'buyer';
  return undefined;
};

const buildCookieName = (key: string): string => `bmp_${encodeURIComponent(key)}`;

const writeCookie = (key: string, value: string): void => {
  const expires = new Date(Date.now() + SHARED_STORAGE_COOKIE_DAYS * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${buildCookieName(key)}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
};

const readCookie = (key: string): string | null => {
  const cookieName = `${buildCookieName(key)}=`;
  const cookies = document.cookie ? document.cookie.split('; ') : [];

  for (const cookieEntry of cookies) {
    if (cookieEntry.startsWith(cookieName)) {
      return decodeURIComponent(cookieEntry.slice(cookieName.length));
    }
  }

  return null;
};

const removeCookie = (key: string): void => {
  document.cookie = `${buildCookieName(key)}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
};

const getStoredValue = (key: string): string | null => {
  const fromLocalStorage = localStorage.getItem(key);
  if (fromLocalStorage !== null) {
    return fromLocalStorage;
  }

  const fromCookie = readCookie(key);
  if (fromCookie !== null) {
    localStorage.setItem(key, fromCookie);
  }

  return fromCookie;
};

const setStoredValue = (key: string, value: string): void => {
  localStorage.setItem(key, value);
  writeCookie(key, value);
};

const removeStoredValue = (key: string): void => {
  localStorage.removeItem(key);
  removeCookie(key);
};

interface LocalAuthUser extends AuthUser {
  password: string;
}

const defaultMockUsers: LocalAuthUser[] = [
  {
    id: 'demo-buyer-1',
    email: 'buyer@buymyplot.com',
    password: 'Buyer@123',
    name: 'Demo Buyer',
    userType: 'buyer',
    phone: '9000000001',
    photoUrl: '',
    savedPropertyIds: [],
  },
  {
    id: 'demo-seller-1',
    email: 'seller@buymyplot.com',
    password: 'Seller@123',
    name: 'Demo Seller',
    userType: 'seller',
    phone: '9000000002',
    photoUrl: '',
    savedPropertyIds: [],
  },
];

const ensureDefaultLocalUsers = (users: LocalAuthUser[]): LocalAuthUser[] => {
  const byEmail = new Map<string, LocalAuthUser>();

  users.forEach((user) => {
    byEmail.set(normalizeEmail(user.email), user);
  });

  defaultMockUsers.forEach((user) => {
    const normalizedEmail = normalizeEmail(user.email);
    if (!byEmail.has(normalizedEmail)) {
      byEmail.set(normalizedEmail, user);
    }
  });

  return Array.from(byEmail.values());
};

const sanitizeLocalUsers = (rawUsers: unknown): LocalAuthUser[] => {
  if (!Array.isArray(rawUsers)) {
    return [];
  }

  const normalizedUsers = new Map<string, LocalAuthUser>();

  rawUsers.forEach((candidate) => {
    if (!candidate || typeof candidate !== 'object') {
      return;
    }

    const user = candidate as Partial<LocalAuthUser>;
    const normalizedEmail = typeof user.email === 'string' ? normalizeEmail(user.email) : '';
    const normalizedPassword = typeof user.password === 'string' ? user.password.trim() : '';
    const normalizedName = typeof user.name === 'string' ? user.name.trim() : '';
    const normalizedUserType = normalizeUserType(user.userType) || normalizeUserType((user as any).role);

    if (!normalizedEmail || !normalizedPassword || !normalizedName || !normalizedUserType) {
      return;
    }

    normalizedUsers.set(normalizedEmail, {
      id: typeof user.id === 'string' && user.id.trim() ? user.id : `local-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      email: normalizedEmail,
      password: normalizedPassword,
      name: normalizedName,
      userType: normalizedUserType,
      phone: typeof user.phone === 'string' ? user.phone : '',
      photoUrl: typeof user.photoUrl === 'string' ? user.photoUrl : '',
      savedPropertyIds: Array.isArray(user.savedPropertyIds) ? user.savedPropertyIds : [],
    });
  });

  return Array.from(normalizedUsers.values());
};

const mergeLocalUserStores = (): LocalAuthUser[] => {
  const fromLocalStorageRaw = localStorage.getItem(LOCAL_USERS_KEY);
  const fromCookieRaw = readCookie(LOCAL_USERS_KEY);

  const parseUsers = (raw: string | null): LocalAuthUser[] => {
    if (!raw) {
      return [];
    }

    try {
      return sanitizeLocalUsers(JSON.parse(raw));
    } catch {
      return [];
    }
  };

  const mergedByEmail = new Map<string, LocalAuthUser>();
  [...parseUsers(fromLocalStorageRaw), ...parseUsers(fromCookieRaw)].forEach((user) => {
    mergedByEmail.set(normalizeEmail(user.email), user);
  });

  return ensureDefaultLocalUsers(Array.from(mergedByEmail.values()));
};

const refreshLocalAuthStore = () => {
  const mergedUsers = ensureDefaultLocalUsers(mergeLocalUserStores());
  setStoredValue(LOCAL_USERS_KEY, JSON.stringify(mergedUsers));

  const storeVersion = getStoredValue(LOCAL_AUTH_STORE_VERSION_KEY);
  if (storeVersion !== CURRENT_AUTH_STORE_VERSION) {
    // Force a complete auth/account refresh for a clean restart.
    removeStoredValue(LOCAL_USERS_KEY);
    removeStoredValue('authToken');
    removeStoredValue('authUser');
    removeStoredValue('byMyPlotResetTokens');
    setStoredValue(LOCAL_AUTH_STORE_VERSION_KEY, CURRENT_AUTH_STORE_VERSION);
  }
};

const getLocalUsers = (): LocalAuthUser[] => {
  const mergedUsers = ensureDefaultLocalUsers(mergeLocalUserStores());
  setStoredValue(LOCAL_USERS_KEY, JSON.stringify(mergedUsers));
  return mergedUsers;
};

const saveLocalUsers = (users: LocalAuthUser[]) => {
  setStoredValue(LOCAL_USERS_KEY, JSON.stringify(users));
};

const mapToAuthUser = (user: LocalAuthUser): AuthUser => ({
  id: user.id,
  email: user.email,
  name: user.name,
  userType: user.userType,
  phone: user.phone,
  photoUrl: user.photoUrl,
  savedPropertyIds: user.savedPropertyIds || [],
});

const syncSavedPropertyStore = (authUser: AuthUser | null): void => {
  saveSavedPropertyIds(authUser?.savedPropertyIds || []);
};

const normalizeAuthUser = (candidate: unknown): AuthUser | null => {
  if (!candidate || typeof candidate !== 'object') {
    return null;
  }

  const source = candidate as any;
  const normalizedEmail = typeof source.email === 'string' ? normalizeEmail(source.email) : '';
  const normalizedName = typeof source.name === 'string' ? source.name.trim() : '';
  const normalizedId = typeof source.id === 'string' && source.id.trim() ? source.id.trim() : '';
  const normalizedUserType = normalizeUserType(source.userType) || normalizeUserType(source.role);

  if (!normalizedEmail || !normalizedName || !normalizedId || !normalizedUserType) {
    return null;
  }

  return {
    id: normalizedId,
    email: normalizedEmail,
    name: normalizedName,
    userType: normalizedUserType,
    phone: typeof source.phone === 'string' ? source.phone : '',
    photoUrl: typeof source.photoUrl === 'string' ? source.photoUrl : '',
    savedPropertyIds: Array.isArray(source.savedPropertyIds) ? source.savedPropertyIds : [],
  };
};

const updateLocalUser = (updatedUser: AuthUser) => {
  const users = getLocalUsers();
  const nextUsers = users.map((user) =>
    user.id === updatedUser.id
      ? {
          ...user,
          name: updatedUser.name,
          photoUrl: updatedUser.photoUrl,
          phone: updatedUser.phone,
          savedPropertyIds: updatedUser.savedPropertyIds || [],
        }
      : user
  );
  saveLocalUsers(nextUsers);
};

const findLocalUser = (emailOrPhone: string, password: string): LocalAuthUser | undefined => {
  const normalizedIdentifier = emailOrPhone.trim();
  const normalizedEmail = normalizeEmail(normalizedIdentifier);
  const normalizedPhone = normalizePhone(normalizedIdentifier);
  const normalizedPassword = password.trim();

  return getLocalUsers().find(
    (user) => {
      const userPhone = normalizePhone(user.phone || '');
      const matchesIdentity =
        normalizeEmail(user.email) === normalizedEmail ||
        (normalizedPhone.length >= 10 && userPhone === normalizedPhone);

      return matchesIdentity && user.password.trim() === normalizedPassword;
    }
  );
};

const findLocalUserByEmail = (email: string): LocalAuthUser | undefined => {
  const normalizedEmail = normalizeEmail(email);
  return getLocalUsers().find((user) => normalizeEmail(user.email) === normalizedEmail);
};

const getResetTokens = (): Record<string, { email: string; expiresAt: number }> => {
  const stored = getStoredValue('byMyPlotResetTokens');
  if (!stored) return {};
  try {
    return JSON.parse(stored) as Record<string, { email: string; expiresAt: number }>;
  } catch {
    return {};
  }
};

const saveResetTokens = (tokens: Record<string, { email: string; expiresAt: number }>) => {
  setStoredValue('byMyPlotResetTokens', JSON.stringify(tokens));
};

const createLocalUser = (
  email: string,
  password: string,
  name: string,
  userType: 'buyer' | 'seller',
  phone?: string
): LocalAuthUser => {
  const users = getLocalUsers();
  const normalizedEmail = normalizeEmail(email);
  if (users.some((user) => normalizeEmail(user.email) === normalizedEmail)) {
    throw new Error('An account with this email already exists.');
  }

  const newUser: LocalAuthUser = {
    id: `local-${Date.now()}`,
    email: normalizedEmail,
    password: password.trim(),
    name: name.trim(),
    userType,
    phone: phone?.trim() || '',
    photoUrl: '',
    savedPropertyIds: [],
  };

  saveLocalUsers([...users, newUser]);
  return newUser;
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize auth state from localStorage on mount
  useEffect(() => {
    if (useLocalAuth) {
      refreshLocalAuthStore();
    }

    const storedToken = getStoredValue('authToken');
    const storedUser = getStoredValue('authUser');

    if (storedToken && storedUser) {
      try {
        const normalizedUser = normalizeAuthUser(JSON.parse(storedUser));
        if (!normalizedUser) {
          throw new Error('Stored auth user is invalid.');
        }

        setToken(storedToken);
        setUser(normalizedUser);
        syncSavedPropertyStore(normalizedUser);
      } catch (err) {
        console.error('Failed to restore auth state from localStorage:', err);
        removeStoredValue('authToken');
        removeStoredValue('authUser');
      }
    }
  }, []);

  useEffect(() => {
    if (user) {
      syncSavedPropertyStore(user);
    }
  }, [user]);

  const saveAuthState = (authUser: AuthUser | null, authToken?: string | null) => {
    if (authUser) {
      setStoredValue('authUser', JSON.stringify(authUser));
    } else {
      removeStoredValue('authUser');
    }

    if (authToken) {
      setStoredValue('authToken', authToken);
    } else if (authToken === null) {
      removeStoredValue('authToken');
    }
  };

  const login = async (
    emailOrPhone: string,
    password: string,
    expectedUserType?: 'buyer' | 'seller'
  ): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      if (useLocalAuth) {
        const matchedUser = findLocalUser(emailOrPhone, password);
        if (!matchedUser) {
          throw new Error('Invalid credentials. Use your registered email or phone with password, or try buyer@buymyplot.com / seller@buymyplot.com demo accounts.');
        }

        if (expectedUserType && matchedUser.userType !== expectedUserType) {
          throw new Error(`This account is a ${matchedUser.userType}. Please use the ${matchedUser.userType === 'seller' ? 'Seller' : 'Buyer'} Login tab.`);
        }

        const newToken = `local-${Date.now()}`;
        const authUser = mapToAuthUser(matchedUser);

        setToken(newToken);
        setUser(authUser);
        saveAuthState(authUser, newToken);
        syncSavedPropertyStore(authUser);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: emailOrPhone, password }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Login failed with status ${response.status}`);
      }

      const data = await response.json();
      const { token: newToken, user: newUser } = data;
      const normalizedUser = normalizeAuthUser(newUser);

      if (!normalizedUser) {
        throw new Error('Login response did not include a valid user account.');
      }

      if (expectedUserType && normalizedUser.userType !== expectedUserType) {
        throw new Error(`This account is a ${normalizedUser.userType}. Please use the ${normalizedUser.userType === 'seller' ? 'Seller' : 'Buyer'} Login tab.`);
      }

      setToken(newToken);
      setUser(normalizedUser);
      setStoredValue('authToken', newToken);
      setStoredValue('authUser', JSON.stringify(normalizedUser));
      syncSavedPropertyStore(normalizedUser);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const signup = async (
    email: string,
    password: string,
    name: string,
    userType: 'buyer' | 'seller',
    phone?: string
  ): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      if (useLocalAuth) {
        createLocalUser(email, password, name, userType, phone);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password, name, userType, phone }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Signup failed with status ${response.status}`);
      }

      await response.json();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Signup failed';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const forgotPassword = async (email: string): Promise<string> => {
    setIsLoading(true);
    setError(null);

    try {
      if (useLocalAuth) {
        const user = findLocalUserByEmail(email);
        if (!user) {
          throw new Error('No account found with this email. Please sign up or try again.');
        }

        const resetToken = `reset-${Date.now()}-${Math.random().toString(36).substr(2, 8)}`;
        const resetTokens = getResetTokens();
        resetTokens[resetToken] = {
          email: user.email,
          expiresAt: Date.now() + 30 * 60 * 1000,
        };
        saveResetTokens(resetTokens);

        const resetLink = `${window.location.origin}/reset-password?token=${encodeURIComponent(resetToken)}`;
        console.log('Password reset link:', resetLink);
        // Try to send the reset link via the server if available (server will use SMTP or jsonTransport)
        try {
          const response = await fetch(`${API_BASE_URL}/send-reset`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: user.email, resetLink }),
          });

          if (response.ok) {
            const responseData = await response.json().catch(() => ({}));
            if (responseData.resetLink) {
              return responseData.resetLink;
            }
          }
        } catch (err) {
          console.warn('Unable to POST reset link to server send-reset endpoint', err);
        }

        return resetLink;
      }

      const response = await fetch(`${API_BASE_URL}/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || `Forgot password failed with status ${response.status}`);
      }

      return data.resetLink || data.message || 'A password reset link has been sent to your email.';
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unable to send reset link';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (token: string, password: string): Promise<void> => {
    setIsLoading(true);
    setError(null);

    try {
      if (useLocalAuth) {
        const tokens = getResetTokens();
        const saved = tokens[token];
        if (!saved || saved.expiresAt < Date.now()) {
          throw new Error('Reset link is invalid or has expired.');
        }

        const users = getLocalUsers();
        const user = users.find((u) => u.email.toLowerCase() === saved.email.toLowerCase());
        if (!user) {
          throw new Error('Account not found for this reset link.');
        }

        user.password = password;
            saveLocalUsers(users);
        delete tokens[token];
        saveResetTokens(tokens);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token, password }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Reset password failed with status ${response.status}`);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unable to reset password';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<Pick<AuthUser, 'name' | 'photoUrl' | 'phone'>>): Promise<void> => {
    if (!user) {
      throw new Error('You must be logged in to update your profile.');
    }

    const updatedUser = {
      ...user,
      ...updates,
      savedPropertyIds: user.savedPropertyIds || [],
    };

    setUser(updatedUser);
    saveAuthState(updatedUser, token);
    updateLocalUser(updatedUser);
    syncSavedPropertyStore(updatedUser);
  };

  const toggleFavorite = async (propertyId: string): Promise<void> => {
    if (!user) {
      throw new Error('Please log in to save properties.');
    }

    const savedPropertyIds = new Set(user.savedPropertyIds || []);
    if (savedPropertyIds.has(propertyId)) {
      savedPropertyIds.delete(propertyId);
    } else {
      savedPropertyIds.add(propertyId);
    }

    const updatedUser = {
      ...user,
      savedPropertyIds: Array.from(savedPropertyIds),
    };
    setUser(updatedUser);
    saveAuthState(updatedUser, token);
    updateLocalUser(updatedUser);
    syncSavedPropertyStore(updatedUser);
  };

  const isFavorite = (propertyId: string): boolean => {
    return user?.savedPropertyIds?.includes(propertyId) ?? false;
  };

  const logout = (): void => {
    setUser(null);
    setToken(null);
    setError(null);

    // Remove from localStorage
    removeStoredValue('authToken');
    removeStoredValue('authUser');
  };

  const isAuthenticated = !!token && !!user;

  const value: AuthContextType = {
    user,
    token,
    isAuthenticated,
    login,
    signup,
    logout,
    forgotPassword,
    resetPassword,
    updateProfile,
    toggleFavorite,
    isFavorite,
    savedCount: user?.savedPropertyIds?.length ?? 0,
    isLoading,
    error,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
