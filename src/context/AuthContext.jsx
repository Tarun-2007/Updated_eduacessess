import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
const savedUser = () => { try { return JSON.parse(localStorage.getItem('eduassess_session') || 'null'); } catch { return null; } };
const decodeToken = token => { try { const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'); return JSON.parse(atob(payload.padEnd(payload.length + (4 - payload.length % 4) % 4, '='))); } catch { return null; } };
const tokenExpired = token => { const payload = decodeToken(token); return !payload || (payload.exp && payload.exp * 1000 <= Date.now()); };
const roleFrom = value => { const raw = value?.role || value?.roles || value?.authorities || value?.authority; const role = Array.isArray(raw) ? raw[0] : raw; return String(role || '').replace(/^ROLE_/i, '').toUpperCase(); };
const userFrom = (data, payload) => ({ id: data?.id, email: data?.email || payload?.sub, name: data?.name || payload?.name || data?.email?.split('@')[0] || payload?.sub?.split('@')[0], role: roleFrom(data) || roleFrom(payload) });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { const token = localStorage.getItem('eduassess_token'); const stored = savedUser(); return token && stored && !tokenExpired(token) ? stored : null; });
  const [loading, setLoading] = useState(false);
  useEffect(() => { const expire = () => setUser(null); window.addEventListener('eduassess:session-expired', expire); return () => window.removeEventListener('eduassess:session-expired', expire); }, []);
  const login = async (email, password) => {
    localStorage.removeItem('eduassess_token'); localStorage.removeItem('eduassess_session'); setUser(null);
    const { data } = await api.post('/auth-service/auth/login', { email, password });
    const token = data.token || data.jwt || data.accessToken || data.jwtToken;
    if (!token) throw new Error('Login succeeded, but the Auth Service did not return a token.');
    if (tokenExpired(token)) throw new Error('The Auth Service returned an expired token. Please try again.');
    const payload = decodeToken(token);
    let next = userFrom(data, payload);
    if (!next.role) {
      const profile = await api.get('/auth-service/auth/profile', { headers: { Authorization: `Bearer ${token}` } });
      next = userFrom(profile.data, payload);
    }
    if (!['STUDENT', 'ADMIN'].includes(next.role)) throw new Error(`The backend returned unsupported role "${next.role || 'unknown'}". Expected STUDENT or ADMIN.`);
    localStorage.setItem('eduassess_token', token); localStorage.setItem('eduassess_session', JSON.stringify(next)); setUser(next); return next;
  };
  const register = async payload => { const role = String(payload.role || 'STUDENT').toUpperCase(); if (!['STUDENT', 'ADMIN'].includes(role)) throw new Error('Choose either STUDENT or ADMIN.'); await api.post('/auth-service/auth/register', { ...payload, role }); };
  const logout = () => { localStorage.removeItem('eduassess_token'); localStorage.removeItem('eduassess_session'); setUser(null); };
  const value = useMemo(() => ({ user, login, register, logout, loading }), [user, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
