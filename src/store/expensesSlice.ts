import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import type { Expense } from '../types';
import { expensesApi } from '../api/expensesApi';

export type ExpensesState = {
  items: Expense[];
  error?: string | null;
};

const initialState: ExpensesState = {
  items: [],
};

export const addExpenseAsync = createAsyncThunk(
  'expenses/addAsync',
  async (
    data: Omit<Expense, 'id'> & Partial<Pick<Expense, 'id'>>,
    { rejectWithValue }
  ) => {
    try {
      return await expensesApi.create(data);
    } catch (e: any) {
      return rejectWithValue(String(e?.message ?? e));
    }
  }
);

export const fetchExpensesAsync = createAsyncThunk(
  'expenses/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      return await expensesApi.list();
    } catch (e: any) {
      return rejectWithValue(String(e?.message ?? e));
    }
  }
);

export const updateExpenseAsync = createAsyncThunk(
  'expenses/update',
  async (
    params: { id: Expense['id']; changes: Partial<Expense> },
    { rejectWithValue }
  ) => {
    try {
      const { id, changes } = params;
      return await expensesApi.update(id, changes);
    } catch (e: any) {
      return rejectWithValue(String(e?.message ?? e));
    }
  }
);

export const deleteExpenseAsync = createAsyncThunk(
  'expenses/delete',
  async (id: Expense['id'], { rejectWithValue }) => {
    try {
      await expensesApi.remove(id);
      return id;
    } catch (e: any) {
      return rejectWithValue(String(e?.message ?? e));
    }
  }
);

const expensesSlice = createSlice({
  name: 'expenses',
  initialState,
  reducers: {
    setExpenses(state, action: PayloadAction<Expense[]>) {
      state.items = action.payload;
    },
    addExpense(state, action: PayloadAction<Expense>) {
      // Prepend newest first
      state.items.unshift(action.payload);
    },
    updateExpense(
      state,
      action: PayloadAction<{ id: Expense['id']; changes: Partial<Expense> }>
    ) {
      const { id, changes } = action.payload;
      const idx = state.items.findIndex(e => e.id === id);
      if (idx !== -1) {
        state.items[idx] = { ...state.items[idx], ...changes };
      }
    },
    deleteExpense(state, action: PayloadAction<Expense['id']>) {
      state.items = state.items.filter(e => e.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder.addCase(addExpenseAsync.fulfilled, (state, action) => {
      state.items.unshift(action.payload);
      state.error = null;
    });
    builder.addCase(addExpenseAsync.rejected, (state, action) => {
      state.error = String(action.payload ?? action.error.message ?? 'Add failed');
    });

    builder.addCase(fetchExpensesAsync.fulfilled, (state, action) => {
      state.items = action.payload;
      state.error = null;
    });
    builder.addCase(fetchExpensesAsync.rejected, (state, action) => {
      state.error = String(action.payload ?? action.error.message ?? 'Fetch failed');
    });

    builder.addCase(updateExpenseAsync.fulfilled, (state, action) => {
      const updated = action.payload;
      const idx = state.items.findIndex((e) => e.id === updated.id);
      if (idx !== -1) state.items[idx] = updated;
      state.error = null;
    });
    builder.addCase(updateExpenseAsync.rejected, (state, action) => {
      state.error = String(action.payload ?? action.error.message ?? 'Update failed');
    });

    builder.addCase(deleteExpenseAsync.fulfilled, (state, action) => {
      const id = action.payload;
      state.items = state.items.filter((e) => e.id !== id);
      state.error = null;
    });
    builder.addCase(deleteExpenseAsync.rejected, (state, action) => {
      state.error = String(action.payload ?? action.error.message ?? 'Delete failed');
    });
  },
});

export const { setExpenses, addExpense, updateExpense, deleteExpense } = expensesSlice.actions;
export default expensesSlice.reducer;

// Selectors
export const selectExpenses = (state: { expenses: ExpensesState }) => state.expenses.items;
export const selectExpenseById = (state: { expenses: ExpensesState }, id: Expense['id']) =>
  state.expenses.items.find(e => e.id === id) ?? null;
