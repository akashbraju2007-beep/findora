import { auth } from './firebase';
import type {
  ItemMatch,
  ItemReport,
  MatchStatus,
  PlatformStats,
  ReportFormInput,
  UserNotification,
  UserProfile,
} from './types';

// In-memory session token for email/password login (never stored in localStorage/sessionStorage)
let memorySessionToken: string | null = null;

export function setMemorySessionToken(token: string | null): void {
  memorySessionToken = token;
}

async function getActiveBearerToken(): Promise<string | null> {
  if (memorySessionToken) return memorySessionToken;
  try {
    await auth.authStateReady();
    if (auth.currentUser) {
      return await auth.currentUser.getIdToken();
    }
  } catch {
    // Fallback if Firebase auth isn't ready
  }
  return null;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  includeAuth = true,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (includeAuth) {
    const token = await getActiveBearerToken();
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }
  return data as T;
}

export const api = {
  getStats: () => apiRequest<PlatformStats>('/api/stats', {}, false),
  getItems: () => apiRequest<{ items: ItemReport[] }>('/api/items', {}, false),
  getItemDetail: (id: number) =>
    apiRequest<{ item: ItemReport; matches: ItemMatch[] }>(`/api/items/${id}`, {}, false),
  getMatches: () => apiRequest<{ matches: ItemMatch[] }>('/api/matches', {}, false),

  submitReport: (payload: ReportFormInput) =>
    apiRequest<{ item: ItemReport; matches: ItemMatch[]; aiMatchError: string | null }>(
      '/api/items',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true,
    ),

  triggerAiScan: (itemId: number) =>
    apiRequest<{ matches: ItemMatch[]; message?: string }>(
      `/api/items/${itemId}/scan`,
      { method: 'POST' },
      true,
    ),

  deleteItem: (itemId: number) =>
    apiRequest<{ deleted: boolean }>(`/api/items/${itemId}`, { method: 'DELETE' }, true),

  updateMatchStatus: (matchId: number, status: MatchStatus) =>
    apiRequest<{ match: ItemMatch }>(
      `/api/matches/${matchId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      true,
    ),

  register: (fullName: string, email: string, password: string) =>
    apiRequest<{ token: string; user: UserProfile }>(
      '/api/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ fullName, email, password }),
      },
      false,
    ),

  login: (email: string, password: string) =>
    apiRequest<{ token: string; user: UserProfile }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      false,
    ),

  googleTokenLogin: (accessToken: string) =>
    apiRequest<{ token: string; user: UserProfile }>(
      '/api/auth/google-token',
      {
        method: 'POST',
        body: JSON.stringify({ accessToken }),
      },
      false,
    ),

  forgotPassword: (email: string) =>
    apiRequest<{ message: string; previewResetCode?: string }>(
      '/api/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
      false,
    ),

  resetPassword: (email: string, code: string, newPassword: string) =>
    apiRequest<{ message: string }>(
      '/api/auth/reset-password',
      {
        method: 'POST',
        body: JSON.stringify({ email, code, newPassword }),
      },
      false,
    ),

  getMe: () => apiRequest<{ user: UserProfile }>('/api/auth/me', {}, true),

  getDashboard: () =>
    apiRequest<{
      profile: UserProfile;
      reports: ItemReport[];
      matches: ItemMatch[];
      notifications: UserNotification[];
    }>('/api/dashboard', {}, true),

  markNotificationRead: (id: number) =>
    apiRequest<{ updated: boolean }>(`/api/notifications/${id}/read`, { method: 'PATCH' }, true),
};
