import reducer, { addExpense, updateExpense, deleteExpense, setExpenses, type ExpensesState } from './expensesSlice';
import type { Expense } from '../types';

describe('expensesSlice reducers', () => {
  const sample: Expense = {
    id: 1,
    title: 'Coffee',
    amount: 3.5,
    category: 'Food',
    date: '2025-09-01T00:00:00.000Z',
    user_id: 0,
  };

  it('setExpenses replaces items', () => {
    const initial: ExpensesState = { items: [] };
    const state = reducer(initial, setExpenses([sample]));
    expect(state.items).toHaveLength(1);
    expect(state.items[0].title).toBe('Coffee');
  });

  it('addExpense prepends new item', () => {
    const initial: ExpensesState = { items: [sample] };
    const added: Expense = { ...sample, id: 2, title: 'Tea' };
    const state = reducer(initial, addExpense(added));
    expect(state.items[0].id).toBe(2);
    expect(state.items[1].id).toBe(1);
  });

  it('updateExpense patches existing item', () => {
    const initial: ExpensesState = { items: [sample] };
    const state = reducer(initial, updateExpense({ id: 1, changes: { amount: 4.2 } }));
    expect(state.items[0].amount).toBe(4.2);
  });

  it('deleteExpense removes by id', () => {
    const initial: ExpensesState = { items: [sample] };
    const state = reducer(initial, deleteExpense(1));
    expect(state.items).toHaveLength(0);
  });
});

