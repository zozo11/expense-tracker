// Simple API base URL for json-server (db.json)
// Priority:
// 1) EXPO_PUBLIC_API_BASE_URL (set this for real devices)
// 2) Emulator defaults (android -> 10.0.2.2, else localhost)
// 3) Fallback to localhost
const envBase =
  ((globalThis as any)?.process?.env?.EXPO_PUBLIC_API_BASE_URL as string | undefined) || '';

// Avoid importing `react-native` so that Node/Jest can import this file.
// You can override platform for tests by setting `globalThis.__RN_PLATFORM__`.
const rnPlatform = (globalThis as any).__RN_PLATFORM__ as string | undefined;
const isAndroid = rnPlatform === 'android';
const defaultHost = isAndroid ? '10.0.2.2' : '192.168.68.62';

export const API_BASE_URL = envBase || `http://${defaultHost}:3001`;
