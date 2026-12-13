import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';
import { signInWithGooglePopup } from '../config/firebase';
import {
  clearSession,
  getStoredToken,
  getStoredUser,
  saveSession,
  UNAUTHORIZED_EVENT,
} from '../utils/session';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getStoredUser);
  const [token, setToken] = useState(getStoredToken);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  useEffect(() => {
    const handleUnauthorized = () => {
      setToken('');
      setUser(null);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/auth/me');
        setUser(data.user);
        saveSession(token, data.user);
      } catch {
        setToken('');
        setUser(null);
        clearSession();
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, [token]);

  const persistSession = (newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    saveSession(newToken, newUser);
  };

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    persistSession(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    persistSession(data.token, data.user);
    return data.user;
  };

  const loginWithFirebase = async (role = 'customer') => {
    const { idToken } = await signInWithGooglePopup();
    const { data } = await api.post('/auth/firebase', { idToken, role });
    persistSession(data.token, data.user);
    return data.user;
  };

  const logout = () => {
    setToken('');
    setUser(null);
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        loginWithFirebase,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
