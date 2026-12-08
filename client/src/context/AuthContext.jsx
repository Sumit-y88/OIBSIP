import { createContext, useContext, useState, useCallback } from 'react';
import {
  USER_TOKEN_KEY,
  USER_DATA_KEY,
  ADMIN_TOKEN_KEY,
  ADMIN_DATA_KEY,
} from '../api/axios';

const AuthContext = createContext(null);

function readStoredUser(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredUser(USER_DATA_KEY));
  const [token, setToken] = useState(() => localStorage.getItem(USER_TOKEN_KEY));

  const [adminUser, setAdminUser] = useState(() => readStoredUser(ADMIN_DATA_KEY));
  const [adminToken, setAdminToken] = useState(() => localStorage.getItem(ADMIN_TOKEN_KEY));

  const loginUser = useCallback((newToken, userData) => {
    localStorage.setItem(USER_TOKEN_KEY, newToken);
    localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
  }, []);

  const updateUser = useCallback((userData) => {
    localStorage.setItem(USER_DATA_KEY, JSON.stringify(userData));
    setUser(userData);
  }, []);

  const logoutUser = useCallback(() => {
    localStorage.removeItem(USER_TOKEN_KEY);
    localStorage.removeItem(USER_DATA_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const loginAdmin = useCallback((newToken, adminData) => {
    localStorage.setItem(ADMIN_TOKEN_KEY, newToken);
    localStorage.setItem(ADMIN_DATA_KEY, JSON.stringify(adminData));
    setAdminToken(newToken);
    setAdminUser(adminData);
  }, []);

  const logoutAdmin = useCallback(() => {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_DATA_KEY);
    setAdminToken(null);
    setAdminUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user?.role === 'user'),
        loginUser,
        updateUser,
        logoutUser,
        adminUser,
        adminToken,
        isAdminAuthenticated: Boolean(adminToken && adminUser?.role === 'admin'),
        loginAdmin,
        logoutAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
