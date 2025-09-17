import type { Expense } from '../types';
import { API_BASE_URL } from '../config';

function base(path: string) {
  return `${API_BASE_URL.replace(/\/$/, '')}/api${path}`;
}

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}

export const expensesApi = {
  async list(): Promise<Expense[]> {
    const url = base('/expenses');
    console.log('[API] GET', url);
    const res = await fetch(url);
    const text = await res.clone().text().catch(() => '<non-json>');
    console.log('[API] GET status', res.status, text.slice(0, 200));
    return json<Expense[]>(res);
  },
  async create(data: Omit<Expense, 'id'> & Partial<Pick<Expense, 'id'>>): Promise<Expense> {
    const url = base('/expenses');
    console.log('[API] POST create', url, data);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const text = await res.clone().text().catch(() => '<non-json>');
    console.log('[API] POST status', res.status, text.slice(0, 200));
    return json<Expense>(res);
  },
  async update(id: Expense['id'], changes: Partial<Expense>): Promise<Expense> {
    const url = base(`/expenses/${id}`);
    console.log('[API] PATCH', url, changes);
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(changes),
    });
    const text = await res.clone().text().catch(() => '<non-json>');
    console.log('[API] PATCH status', res.status, text.slice(0, 200));
    return json<Expense>(res);
  },
  async remove(id: Expense['id']): Promise<void> {
    const url = base(`/expenses/${id}`);
    console.log('[API] DELETE', url);
    const res = await fetch(url, { method: 'DELETE' });
    console.log('[API] DELETE status', res.status);
    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  },
};
