import React, { createContext, useContext, useState } from 'react';
import axiosClient from '../api/axiosClient';
import type { User } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<User>;
  register: (payload: {
    name: string;
    phone: string;
    email?: string;
    password: string;
    address?: string;
  }) => Promise<void>;
  updateLocalUser: (updated: Partial<User>) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialAuth] = useState(() => {
    const savedToken = localStorage.getItem('qt_token');
    const savedUser = localStorage.getItem('qt_user');
    if (savedToken && savedUser) {
      try {
        return { token: savedToken, user: JSON.parse(savedUser) as User };
      } catch {
        localStorage.removeItem('qt_token');
        localStorage.removeItem('qt_user');
      }
    }
    return { token: null, user: null };
  });
  const [user, setUser] = useState<User | null>(initialAuth.user);
  const [token, setToken] = useState<string | null>(initialAuth.token);
  const loading = false;

  const login = async (identifier: string, password: string): Promise<User> => {
    const res = await axiosClient.post('/auth/login', { identifier, password });
    const { token: newToken, user: loggedInUser } = res.data;
    localStorage.setItem('qt_token', newToken);
    localStorage.setItem('qt_user', JSON.stringify(loggedInUser));
    setToken(newToken);
    setUser(loggedInUser);
    return loggedInUser;
  };

  const register = async (payload: {
    name: string;
    phone: string;
    email?: string;
    password: string;
    address?: string;
  }) => {
    await axiosClient.post('/auth/register', payload);
  };

  const updateLocalUser = (updated: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const next = { ...prev, ...updated };
      localStorage.setItem('qt_user', JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    localStorage.removeItem('qt_token');
    localStorage.removeItem('qt_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, updateLocalUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);