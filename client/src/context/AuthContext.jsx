import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [providers, setProviders] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedHostel, setSelectedHostelState] = useState(
    () => localStorage.getItem('sc_hostel') || 'BH-9 (Mega Hostel)'
  );

  const setSelectedHostel = useCallback((hostel) => {
    setSelectedHostelState(hostel);
    localStorage.setItem('sc_hostel', hostel);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const [me, prov] = await Promise.all([apiRequest('/api/auth/me'), apiRequest('/api/auth/providers')]);
      setUser(me.user || null);
      setProviders(prov);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const loginDemo = async (customProfile = {}) => {
    const res = await apiRequest('/api/auth/demo', {
      method: 'POST',
      body: JSON.stringify(customProfile),
    });
    if (res.token) localStorage.setItem('sc_jwt', res.token);
    setUser(res.user);
    setAuthModalOpen(false);
    return res.user;
  };

  const linkSwiggyPkce = async () => {
    const init = await apiRequest('/api/auth/swiggy-pkce/init', { method: 'POST' });
    if (user) {
      const done = await apiRequest('/api/auth/swiggy-pkce/complete', { method: 'POST' });
      setUser(done.user);
      return { init, done };
    }
    return { init };
  };

  const updatePreferences = async (patch) => {
    const res = await apiRequest('/api/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' }).catch(() => {});
    localStorage.removeItem('sc_jwt');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        providers,
        loading,
        authModalOpen,
        setAuthModalOpen,
        selectedHostel,
        setSelectedHostel,
        refreshAuth,
        loginDemo,
        linkSwiggyPkce,
        updatePreferences,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
