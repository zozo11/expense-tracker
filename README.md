# Expense Tracker (React Native + Expo)

A simple expense tracking app built with React Native, Expo, Redux Toolkit, and React Navigation.

## Prerequisites
- Node.js (LTS) and npm
- iOS Simulator (Xcode) or Android Emulator (Android Studio), or the Expo Go app on your device

## Install Dependencies
```
npm install
```

## Start the App
- Start both the app and the API with one command:
```
npm start
```
- This runs the Expo dev server and your custom API server on port `3001`.
- Platform shortcuts after the server starts:
  - Press `i` to open iOS Simulator
  - Press `a` to open Android Emulator
  - Press `w` to open Web
  - Or scan the QR code with the Expo Go app (on the same network)

## Mock API (db.json)
The custom API server (json-server under the hood) starts automatically when you run `npm start`.

- Base URL: `http://localhost:3001/api`
- Manual start (optional): `npm run api`
- Example endpoints:
  - `GET /api/expenses`
  - `POST /api/expenses`
  - `PATCH /api/expenses/:id`
  - `DELETE /api/expenses/:id`

### Example Routes
Depending on your `db.json` structure, typical endpoints might look like:
- `GET /expenses`
- `POST /expenses`
- `GET /expenses/:id`
- `PATCH /expenses/:id`
- `DELETE /expenses/:id`

### Example db.json
If your `db.json` is empty, you can seed it like this:
```
{
  "expenses": [
    {
      "id": 1,
      "title": "Coffee",
      "amount": 3.5,
      "category": "Food",
      "date": "2025-09-01"
    }
  ],
   "users": [
    {
      "user_id": 1,
      "user_name": "username",
      "password": "1234567",
      "is_login": true,
      "token": "tokens",
      "token_expires": "2000-01-01T00:00:00.808Z",
      "currency": "NZD"
    }
  ]
}
```

## Troubleshooting
- If `expo` is not found, ensure you ran `npm install` and start via `npm start`.

## Tailwind CSS (NativeWind)
- Folder for CSS: `src/css/` (web only `global.css`).
- Config files added: `tailwind.config.js` and `babel.config.js` (with `nativewind` plugin).

### Install dependencies
Run these once to enable Tailwind-style classes in React Native:
```
npm install nativewind tailwindcss
```

### Usage
- React Native: add `className` props to your components, e.g. `<Text className="text-xl font-semibold" />`.
- Web: `index.web.ts` imports `src/css/global.css` so Tailwind utilities work when you run `npm run web`.

If you see a Babel plugin error for `nativewind/babel`, install the packages above and restart the bundler.

## API Base URL
- Configure the API base so real devices can reach your machine:
  - Set env var when starting: `EXPO_PUBLIC_API_BASE_URL=http://<your-LAN-IP>:3001 npm start`
  - Default is `http://localhost:3001` which works for iOS Simulator/Android Emulator.
- The app uses the `/api` namespace (e.g., `http://<base>:3001/api/expenses`).

## Testing
- Run unit tests:
```
npx jest
```
- Coverage:
  - Redux slices reducers for expenses and settings
- Notes:
  - Component tests can be added with `@testing-library/react-native` when desired

## State & Navigation Overview

This app uses a simple, explicit data flow built around Redux Toolkit and React Navigation.

- React Query for Expenses
  - Provider: `src/App.tsx` wraps the app with `QueryClientProvider` from `@tanstack/react-query`.
  - Query module: `src/query/expenses.ts`
    - Keys: `expensesKeys.all`, `expensesKeys.list(userId)` for cache scoping
    - Hook: `useExpenses(userId?)` reads the list via `expensesApi.list()` and, if a `userId` is provided, filters records by `user_id`. It normalizes `userId` (undefined/'' → 0) so client and server defaults match.
    - Invalidation: `useInvalidateExpenses()` returns a helper to invalidate cache after mutations.
  - Mutations and cache refresh:
    - We keep existing Redux thunks for server writes (see below). After success, pages call React Query invalidation to refresh lists:
      - `src/screens/AddExpenseScreen.tsx`: after `addExpenseAsync(...).unwrap()`, calls `queryClient.invalidateQueries({ queryKey: expensesKeys.list(uid) })` and `expensesKeys.all`.
      - `src/screens/ExpenseDetailsScreen.tsx`: after `updateExpenseAsync(...).unwrap()`, invalidates the same keys.
  - API: `src/api/expensesApi.ts` centralizes REST calls to `/api/expenses` (list/create/update/delete). The server (`server/index.js`) also ensures `user_id` is always numeric and defaults to `0`.

- State Management (Redux Toolkit)
  - Store: `src/store/store.ts` wires two slices:
    - `expensesSlice`: holds `items` and reducers (`setExpenses`, `addExpense`, `updateExpense`, `deleteExpense`). Async thunks call the API (`fetchExpensesAsync`, `addExpenseAsync`, `updateExpenseAsync`, `deleteExpenseAsync`).
    - `settingsSlice`: holds auth + user settings (`token`, `token_expires`, `is_login`, `user_name`, `user_id`, `currency`). Thunks: `login`, `register`, `fetchUserInfo`, `updateUserInfo`.
  - Selectors: lightweight functions in slices; components consume via `useSelector`.
  - Side effects: isolated in thunks; API calls are centralized under `src/api/` to keep reducers pure.

- How Redux + React Query work together here
  - Reads: Expense lists are fetched with React Query (`useExpenses`) for caching, refetch, and background updates.
  - Writes: We reuse existing Redux thunks for create/update/delete to keep mutation paths simple and typed with the store. On success, screens invalidate React Query caches so list UIs refresh automatically.
  - Non‑React‑Query state: Authentication and settings live in Redux (`settingsSlice`). Login/Register thunks update `token`, `token_expires`, `is_login` and user info; protected PATCH requests include `Authorization: Bearer <token>`.

- Data Fetching Strategy
  - Lists are read with React Query hooks for caching; mutations use Redux thunks and then invalidate queries to refresh.

- Navigation (React Navigation)
  - Stack + Tabs: `src/navigation/AppNavigator.tsx` defines a `RootStackParamList` with types for each route. Home lists expenses; AddExpense adds items; ExpenseDetails shows/edit one item; Settings handles login/register/edit/logout.
  - Strong typing: screens use `RouteProp`/`StackNavigationProp` so `route.params` and `navigation.navigate` are fully typed. This reduces runtime mistakes and improves DX.

- Auth & API
  - API base is configurable via `EXPO_PUBLIC_API_BASE_URL` (see “API Base URL”).
  - Auth flows via `settingsApi.login`/`register`; server (`server/index.js`) writes `token`, `token_expires`, `is_login` to `db.json`.
  - Protected updates (e.g., PATCH settings) include `Authorization: Bearer <token>`.

- Testing & CI
  - Jest + `jest-expo` preset; unit tests for slices;.
  - GitHub Actions CI runs type check + unit tests on push/PR.
