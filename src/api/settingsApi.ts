import { API_BASE_URL } from '../config';
import { LoginRequest, LoginResponse, RegisterRequest, RegisterResponse, Settings } from '../types';


function base(path: string) {
  return `${API_BASE_URL.replace(/\/$/, '')}/api${path}`;
}

export function isTokenExpired(token_expires?: string): boolean {
  if (!token_expires) return true;
  const exp = Date.parse(token_expires);
  if (Number.isNaN(exp)) return true;
  return Date.now() >= exp;
}

export const settingsApi = {
  // Login to obtain a JWT; the server also stores token/token_expires on the user in db.json
  async login(req: LoginRequest): Promise<LoginResponse> {
    const url = base('/auth/login');
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Login failed (${res.status}): ${text}`);
    }
    return (await res.json()) as LoginResponse;
  },
  // Register (create account) and receive a JWT; also persists the user to db.json
  async register(req: RegisterRequest): Promise<RegisterResponse> {
    const url = base('/auth/register');
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Register failed (${res.status}): ${text}`);
    }
    return (await res.json()) as RegisterResponse;
  },

  async updateSettings(id: string | number, changes: Partial<Settings>, token?: string): Promise<Settings> {
    const url = base(`/settings/${id}`);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(url, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(changes),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Update settings failed (${res.status}): ${text}`);
    }
    return (await res.json()) as Settings;
  },

  async getSettings(id: number | string, token?: string): Promise<Settings> {
    const url = base(`/settings/${id}`);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(url, { method: 'GET', headers });
    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(`Get settings failed (${res.status}): ${text}`);
    }
    return (await res.json()) as Settings;
  },

};
