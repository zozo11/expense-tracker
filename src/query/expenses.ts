import { useQuery, useQueryClient } from '@tanstack/react-query';
import { expensesApi } from '../api/expensesApi';
import type { Expense } from '../types';

export const expensesKeys = {
  all: ['expenses'] as const,
  list: (userId: string | number | 0) => ['expenses', { userId }] as const,
};

export function useExpenses(userId?: string | number) {
  // Treat empty string/undefined/null as 0 to align with server default
  const uid = (() => {
    const n = Number(userId);
    return Number.isFinite(n) && String(userId).length > 0 ? n : 0;
  })();
  return useQuery<Expense[]>({
    queryKey: expensesKeys.list(uid),
    queryFn: () => expensesApi.list(),
    select: (data) => data.filter((e) => Number(e.user_id) === uid),
  });
}

export function useInvalidateExpenses() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: expensesKeys.all });
}
