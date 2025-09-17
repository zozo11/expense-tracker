import reducer, { setIsLogin, setUserName, setUserId, setCurrency, setToken } from './settingsSlice';
import type { Settings } from '../types';

describe('settingsSlice reducers', () => {
  const initial: Settings = {
    currency: 'USD',
    user_id: 0,
    user_name: '',
    password: '',
    is_login: false,
    token: '',
    token_expires: undefined,
    error: null,
  };

  it('setIsLogin updates flag', () => {
    const state = reducer(initial, setIsLogin(true));
    expect(state.is_login).toBe(true);
  });

  it('setUserName updates name', () => {
    const state = reducer(initial, setUserName('alice'));
    expect(state.user_name).toBe('alice');
  });

  it('setUserId updates id', () => {
    const state = reducer(initial, setUserId(5));
    expect(state.user_id).toBe(5);
  });

  it('setCurrency updates currency', () => {
    const state = reducer(initial, setCurrency('EUR'));
    expect(state.currency).toBe('EUR');
  });

  it('setToken updates token and expiry', () => {
    const state = reducer(initial, setToken({ token: 't1', token_expires: '2026-01-01T00:00:00.000Z' }));
    expect(state.token).toBe('t1');
    expect(state.token_expires).toBe('2026-01-01T00:00:00.000Z');
  });
});

