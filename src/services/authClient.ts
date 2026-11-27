// Client-Side Authentication and API Service
// Connects to the secure server authorization layer

import { getApiUrl } from './apiConfig';

export type UserRole = 'developer' | 'admin' | 'operator' | 'driver' | 'docs';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  operatorId?: string;
  expiresAt?: number;
}

export interface DemoAccount {
  role: UserRole;
  email: string;
  name: string;
  description: string;
}

const TOKEN_KEY = 'spc_auth_token';
const USER_KEY = 'spc_auth_user';
const CSRF_KEY = 'spc_csrf_token';

export const authClient = {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  getCsrfToken(): string | null {
    return localStorage.getItem(CSRF_KEY);
  },

  setSession(token: string, user: AuthUser, csrfToken?: string) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    if (csrfToken) {
      localStorage.setItem(CSRF_KEY, csrfToken);
    }
  },

  clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(CSRF_KEY);
  },

  getCurrentUser(): AuthUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  async login(email: string, password: string): Promise<{ success: boolean; user?: AuthUser; error?: string }> {
    try {
      const cleanEmail = (email || '').trim().toLowerCase();
      const res = await fetch(getApiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Login failed' };
      }
      this.setSession(data.token, data.user, data.csrfToken);
      return { success: true, user: data.user };
    } catch (err: any) {
      const isLocal = typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
      return {
        success: false,
        error: isLocal
          ? 'Authentication server unavailable. Verify server.ts is running on port 3000.'
          : 'Authentication server unavailable. Check your Netlify Functions deployment or backend API service status.',
      };
    }
  },

  async logout(): Promise<void> {
    const token = this.getToken();
    const csrf = this.getCsrfToken();
    if (token) {
      try {
        await fetch(getApiUrl('/api/auth/logout'), {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
          },
        });
      } catch (err) {
        console.error('Logout request failed', err);
      }
    }
    this.clearSession();
  },

  async revokeAllSessions(): Promise<{ success: boolean; revokedSessionsCount?: number }> {
    const token = this.getToken();
    const csrf = this.getCsrfToken();
    if (!token) return { success: false };
    try {
      const res = await fetch(getApiUrl('/api/auth/revoke-all'), {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
        },
      });
      const data = await res.json();
      this.clearSession();
      return { success: res.ok, revokedSessionsCount: data.revokedSessionsCount };
    } catch {
      this.clearSession();
      return { success: false };
    }
  },

  async getDemoAccounts(): Promise<DemoAccount[]> {
    try {
      const res = await fetch(getApiUrl('/api/auth/demo-accounts'));
      if (!res.ok) return [];
      const data = await res.json();
      return data.accounts || [];
    } catch {
      return [];
    }
  },

  async resetDemoAccounts(): Promise<{ success: boolean; message?: string; error?: string }> {
    try {
      const res = await fetch(getApiUrl('/api/auth/reset-demo-accounts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data.error || 'Failed to reset demo accounts' };
      }
      return { success: true, message: data.message };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error connecting to reset endpoint' };
    }
  },

  async fetchSystemHealth(): Promise<any> {
    const token = this.getToken();
    const res = await fetch(getApiUrl('/api/developer/system-health'), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to fetch technical console diagnostics');
    }
    return res.json();
  },

  async fetchAuditLogs(): Promise<any> {
    const token = this.getToken();
    const res = await fetch(getApiUrl('/api/developer/audit-logs'), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to fetch audit logs');
    }
    return res.json();
  },

  async updateFeatureFlags(flags: any, reauthPassword: string): Promise<any> {
    const token = this.getToken();
    const csrf = this.getCsrfToken();
    const res = await fetch(getApiUrl('/api/developer/feature-flags'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
      },
      body: JSON.stringify({ flags, reauthPassword }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update feature flags');
    }
    return res.json();
  },

  async triggerBackup(reauthPassword: string): Promise<any> {
    const token = this.getToken();
    const csrf = this.getCsrfToken();
    const res = await fetch(getApiUrl('/api/developer/trigger-backup'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
      },
      body: JSON.stringify({ reauthPassword }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to trigger backup');
    }
    return res.json();
  },
};
