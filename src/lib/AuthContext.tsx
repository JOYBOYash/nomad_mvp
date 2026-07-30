import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { db } from './db';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';

interface AuthContextType {
  user: User | null;
  persistedUser: User | null;
  login: (email: string, name: string, avatarUrl?: string) => Promise<void>;
  confirmPersistedLogin: () => void;
  clearPersistedLogin: () => void;
  logout: () => void;
  loading: boolean;
  updateUser: (updates: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>(null!);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [persistedUser, setPersistedUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem('nomad_auth_user');
    const sessionActive = sessionStorage.getItem('nomad_session_active');

    if (stored) {
      if (sessionActive) {
        setUser(JSON.parse(stored));
      } else {
        setPersistedUser(JSON.parse(stored));
      }
    }

    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser && firebaseUser.email && firebaseUser.displayName) {
        try {
          const dbUser = await db.loginOrCreateUser(
            firebaseUser.email,
            firebaseUser.displayName,
            firebaseUser.photoURL || undefined
          );
          setUser(dbUser);
          localStorage.setItem('nomad_auth_user', JSON.stringify(dbUser));
          sessionStorage.setItem('nomad_session_active', '1');
        } catch (error) {
          console.error("Failed to synchronize user session from Firebase auth state change:", error);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, name: string, avatarUrl?: string) => {
    const dbUser = await db.loginOrCreateUser(email, name, avatarUrl);
    setUser(dbUser);
    localStorage.setItem('nomad_auth_user', JSON.stringify(dbUser));
    sessionStorage.setItem('nomad_session_active', '1');
  };

  const confirmPersistedLogin = () => {
    if (persistedUser) {
      setUser(persistedUser);
      sessionStorage.setItem('nomad_session_active', '1');
    }
  };

  const clearPersistedLogin = () => {
    setPersistedUser(null);
    localStorage.removeItem('nomad_auth_user');
  };

  const logout = () => {
    setUser(null);
    setPersistedUser(null);
    localStorage.removeItem('nomad_auth_user');
    sessionStorage.removeItem('nomad_session_active');
  };

  const updateUser = async (updates: Partial<User>) => {
    if (!user) return;
    const updatedUser = await db.updateProfile(user.id, updates);
    setUser(updatedUser);
    localStorage.setItem('nomad_auth_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider value={{ user, persistedUser, login, confirmPersistedLogin, clearPersistedLogin, logout, loading, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
