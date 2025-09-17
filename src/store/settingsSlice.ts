import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Settings, Currency, RegisterRequest, LoginRequest, LoginResponse, RegisterResponse } from '../types';
import { settingsApi } from '../api/settingsApi';

const initialState: Settings = {
  currency: 'NZD',
  user_id: 0,
  user_name: '',
  password: '',
  is_login: false,
  token:'',
  token_expires: undefined,
};

// Fetch a user's settings from the server
export const fetchUserInfo = createAsyncThunk<
  Settings,
  { userId: number | string; token?: string; }
>(
  'settings/fetchUserInfo',
  async (args, { rejectWithValue }) => {
    try {
      const { userId, token } = args;
      const data = await settingsApi.getSettings(userId, token);
      return data;
    } catch (err: any) {
      return rejectWithValue(err?.message || 'Failed to fetch user info');
    }
  }
);

export const updateUserInfo = createAsyncThunk<
  Settings,
  {userId: number | string;  changes:Partial<Settings>; token?: string; }
>(
  'settings/updateUserInfor',
  async (args, {rejectWithValue}) => {
    try{
      const {userId, changes, token} = args;
      const data = await settingsApi.updateSettings(userId, changes, token);
      return data;
    }catch(err: any){
      return rejectWithValue(err?.message || 'Failed to update user info');
    }
  }
);

export const login = createAsyncThunk<LoginResponse, LoginRequest>(
  'settings/login',
  async (args, { rejectWithValue }) => {
    try {
      return await settingsApi.login(args);
    } catch (err: any) {
      return rejectWithValue(err?.message || 'Failed to login');
    }
  }
);

export const register = createAsyncThunk<RegisterResponse, RegisterRequest>(
  'settings/register',
  async (args, { rejectWithValue }) => {
    try {
      return await settingsApi.register(args);
    } catch (err: any) {
      return rejectWithValue(err?.message || 'Failed to register');
    }
  }
);


const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    setCurrency(state, action: PayloadAction<Currency>) {
      state.currency = action.payload;
    },
    setUserName(state, action: PayloadAction<string>) {
      state.user_name = action.payload;
    },
    setUserId(state, action: PayloadAction<number>) {
      state.user_id = action.payload;
    },
    setPassword(state, action: PayloadAction<string>) {
      state.password = action.payload;
    },
    setIsLogin(state, action: PayloadAction<boolean>) {
      state.is_login = action.payload;
    },
    setToken(state, action: PayloadAction<{ token: string; token_expires?: string }>) {
      state.token = action.payload.token;
      state.token_expires = action.payload.token_expires;
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload ?? null;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchUserInfo.fulfilled, (state, action) => {
      const next = action.payload;
      state.currency = next.currency ?? state.currency;
      state.user_id = next.user_id;
      state.user_name = next.user_name;
      state.is_login = typeof next.is_login === 'boolean' ? next.is_login : state.is_login;
      // Do not overwrite password/token here unless you intend to
      if (next.token) state.token = next.token;
      if (next.token_expires) state.token_expires = next.token_expires;
    });
    builder.addCase(updateUserInfo.fulfilled, (state, action)=>{
      const update = action.payload;
      state.currency = update.currency ?? state.currency;
      state.user_id = update.user_id;
      state.user_name = update.user_name;
    });
    builder.addCase(register.fulfilled, (state, action) => {
      const { token, token_expires, user } = action.payload;
      state.token = token;
      if (token_expires) state.token_expires = token_expires;
      state.is_login = true;
      state.user_name = user.user_name;
      const uid = user.user_id ?? 0;
      const parsed = typeof uid === 'string' ? Number(uid) : uid;
      if (!Number.isNaN(parsed as number)) state.user_id = parsed as number;
    });
    builder.addCase(register.rejected, (state, action) => {
      state.error = String(action.payload ?? action.error.message ?? 'Failed to register');
    });

    builder.addCase(login.fulfilled, (state, action) => {
      const { token, token_expires, user } = action.payload;
      state.token = token;
      if (token_expires) state.token_expires = token_expires;
      state.is_login = true;
      state.user_name = user.user_name;
      const uid = user.user_id ?? 0;
      const parsed = typeof uid === 'string' ? Number(uid) : uid;
      if (!Number.isNaN(parsed as number)) state.user_id = parsed as number;
    });
    builder.addCase(login.rejected, (state, action) => {
      state.error = String(action.payload ?? action.error.message ?? 'Failed to login');
    });
  },
});

export const { setCurrency, setUserName, setUserId, setPassword, setIsLogin, setToken, setError } = settingsSlice.actions;
export default settingsSlice.reducer;
