export type Expense = {
  id: string | number; 
  title: string;
  amount: number;
  category?: Category;
  date: string;
  user_id: string | number;
};

export type Currency = 'USD' | 'RMB' | 'NZD' |  'EUR' | 'GBP' | 'CAD' | 'AUD' | 'JPY' | 'CNY';

export type Settings = {
  currency?: Currency;
  user_name: string;
  user_id: number | string;
  password: string;
  is_login: boolean;
  token: string;
  token_expires?: string;
  error?: string | null;
};

export type LoginRequest = { username: string; password: string };
export type LoginResponse = {
  token: string;
  token_expires?: string;
  user: { user_id?: number | string; user_name: string };
};
export type RegisterRequest = { username: string; password: string; currency?: Currency };
export type RegisterResponse = LoginResponse;

export type Category =
  | "Other"
  | "Food"
  | "Transportation"
  | "Housing"
  | "Utilities"
  | "Groceries"
  | "Health"
  | "Education"
  | "Electronics"
  | "Entertainment"
  | "Family"
  | "Clothing"
  | "Miscellaneous";

// Runtime list of categories for UI (dropdowns, validation)
export const CategoryOptions = [
  "Other",
  "Food",
  "Transportation",
  "Housing",
  "Utilities",
  "Groceries",
  "Health",
  "Education",
  "Electronics",
  "Entertainment",
  "Family",
  "Clothing",
  "Miscellaneous",
] as const;
