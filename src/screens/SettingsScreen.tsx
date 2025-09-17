import React from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, Platform, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../store/store';
import { fetchUserInfo, login, register, setIsLogin, setToken, updateUserInfo } from '../store/settingsSlice';
import { isTokenExpired } from '../api/settingsApi';
import { Currency } from '../types';
import { settingsApi } from '../api/settingsApi';
import { Picker } from '@react-native-picker/picker';

export default function SettingsScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const settings = useSelector((state: RootState) => state.settings);
  const needAuth = !settings.token || isTokenExpired(settings.token_expires);
  const [username, setUsername]   =  React.useState('');
  const [password, setPassword] = React.useState('');
  const [currency, setCurrency] = React.useState<Currency>('NZD');
  const [mode, setMode] = React.useState<'login' | 'register'>('login');
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [editing, setEditing] = React.useState(false);
  const [nameEdit, setNameEdit] = React.useState('');
  const [currencyEdit, setCurrencyEdit] = React.useState<Currency>('NZD');
  const [showRegCurrencyPicker, setShowRegCurrencyPicker] = React.useState(false);
  const [showEditCurrencyPicker, setShowEditCurrencyPicker] = React.useState(false);
  const currencyOptions: Currency[] = ['USD','RMB','NZD','EUR','GBP','CAD','AUD','JPY','CNY'];
  const onSubmit = async () => {
    try {
      setAuthError(null);
      if (mode === 'login') {
        await dispatch(login({ username, password })).unwrap();
      } else {
        await dispatch(register({ username, password, currency })).unwrap();
      }
    }catch(err:any){
      const msg = String(err?.message || err);
      console.warn('Auth error', msg);
      if (msg.includes('(401)')) {
        setAuthError('User or account not exist, please create a new account.');
        setMode('register');
      } else {
        setAuthError('Login/Register fail, Please try again.');
      }
    }
  }

  // Fetch from server on first mount
  React.useEffect(() => {
    if(!needAuth && settings.user_id){
      dispatch(fetchUserInfo({userId:settings.user_id, token:settings.token}));
    }
  }, [dispatch, needAuth, settings.user_id, settings.token, settings.token_expires]);

  React.useEffect(() => {
    if (!needAuth) {
      setNameEdit(String(settings.user_name || ''));
      setCurrencyEdit((settings.currency as Currency) || 'NZD');
    }
  }, [needAuth, settings.user_name, settings.currency]);
  if (needAuth) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f6f6f6' }} edges={['left', 'right']}>
          <View className="flex-1 justify-center bg-white mb-3 py-2 px-8">
            <Text className="text-xl font-medium pb-3">Login / Register</Text>
            {authError && <Text className="text-red-600 mb-2">{authError}</Text>}

            <Text className="text-base  text-gray-600 pt-">User Name</Text>
              <TextInput
                value={username}
                onChangeText={setUsername}
                placeholder="User name"
                className="border border-gray-300 rounded px-3 py-2 mb-3"
                autoCapitalize="none"
              />

              <Text className="text-base text-gray-600 ">Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                secureTextEntry
                className="border border-gray-300 rounded px-3 py-2 mb-3"
              />

          {mode === 'register' && (
            <>
              <Text className="text-base text-gray-600 mb-2">Currency</Text>
              <Pressable
                className="border border-gray-300 rounded px-3 py-2 mb-4"
                onPress={() => setShowRegCurrencyPicker(true)}
              >
                <Text className="text-base">{currency}</Text>
              </Pressable>
              <Modal
                visible={showRegCurrencyPicker}
                transparent
                animationType="fade"
                onRequestClose={() => setShowRegCurrencyPicker(false)}
              >
                <View className="flex-1 items-center justify-center bg-black/40">
                  <View className="bg-white w-11/12 rounded p-3">
                    <Text className="text-base font-semibold mb-2">Choose Currency</Text>
                    <View className="border border-gray-300 rounded mb-3">
                      <Picker selectedValue={currency} onValueChange={(v) => setCurrency(v as Currency)}>
                        {currencyOptions.map((c) => (
                          <Picker.Item key={c} label={c} value={c} />
                        ))}
                      </Picker>
                    </View>
                    <View className="flex-row justify-end">
                      <Pressable className="px-4 py-2" onPress={() => setShowRegCurrencyPicker(false)}>
                        <Text className="text-blue-600">Done</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </Modal>
            </>
          )}

            <View className="flex-row mb-3">
              <Pressable
                onPress={() => setMode('login')}
                accessibilityRole="link"
                hitSlop={8}
              >
                  {({ pressed }) => (
                    <Text
                      className={`${mode === 'login' ? 'text-green-600' : 'text-gray-500'} underline ${pressed ? 'opacity-70' : ''}`}
                    >
                      Login Account
                    </Text>
                  )}
              </Pressable>
              <Pressable
                accessibilityRole="link"
                hitSlop={8}
                onPress={() => setMode('register')}
              >
                {({ pressed }) => (
                  <Text
                    className={`${mode === 'register' ? 'text-green-600' : 'text-gray-500'} underline ${pressed ? 'opacity-70' : ''} ml-4`}
                  >
                    Register Account
                  </Text>
                )}
              </Pressable>
            </View>

            <Pressable className="rounded px-4 py-3 bg-green-600" onPress={onSubmit}>
              <Text className="text-white font-semibold text-center">
                {mode === 'login' ? 'Login' : 'Register'}
              </Text>
            </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f6f6f6' }} edges={['left', 'right']}>
      <View className="flex-1 bg-white p-4">
        <View className="flex-row items-center justify-between mb-3">
          <Text className="text-lg font-semibold">Account Setting</Text>
          <Pressable
            className="px-3 py-2 rounded bg-blue-600"
            onPress={() => setEditing((v) => !v)}
          >
            <Text className="text-white">{editing ? 'Cancel' : 'Edit'}</Text>
          </Pressable>
        </View>

        {!editing ? (
          <View>
            <Text>User Name: {settings.user_name}</Text>
            <Text>User ID: {settings.user_id}</Text>
            <Text>Currency: {settings.currency ?? '-'}</Text>
          </View>
        ) : (
          <View>
            <Text className="text-sm text-gray-600 mb-2">User Name</Text>
            <TextInput
              value={nameEdit}
              onChangeText={setNameEdit}
              placeholder="User name"
              className="border border-gray-300 rounded px-3 py-2 mb-3"
              autoCapitalize="none"
            />

            <Text className="text-sm text-gray-600 mb-2">Currency</Text>
          <Pressable
            className="border border-gray-300 rounded px-3 py-2 mb-3"
            onPress={() => setShowEditCurrencyPicker(true)}
          >
            <Text className="text-base">{currencyEdit}</Text>
          </Pressable>
          <Modal
            visible={showEditCurrencyPicker}
            transparent
            animationType="fade"
            onRequestClose={() => setShowEditCurrencyPicker(false)}
          >
            <View className="flex-1 items-center justify-center bg-black/40">
              <View className="bg-white w-11/12 rounded p-3">
                <Text className="text-base font-semibold mb-2">Choose Currency</Text>
                <View className="border border-gray-300 rounded mb-3">
                  <Picker selectedValue={currencyEdit} onValueChange={(v) => setCurrencyEdit(v as Currency)}>
                    {currencyOptions.map((c) => (
                      <Picker.Item key={c} label={c} value={c} />
                    ))}
                  </Picker>
                </View>
                <View className="flex-row justify-end">
                  <Pressable className="px-4 py-2" onPress={() => setShowEditCurrencyPicker(false)}>
                    <Text className="text-blue-600">Done</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </Modal>

            <Pressable
              className="rounded px-4 py-3 bg-green-600 w-28"
              onPress={async () => {
                try {
                  await dispatch(
                    updateUserInfo({
                      userId: settings.user_id,
                      changes: { user_name: nameEdit, currency: currencyEdit },
                      token: settings.token,
                    })
                  ).unwrap();
                  setEditing(false);
                } catch (e) {
                  console.warn('Update failed', e);
                }
              }}
            >
              <Text className="text-white text-center">Save</Text>
            </Pressable>
          </View>
        )}

        <View className="mt-6">
          <Pressable
            className="px-4 py-2 rounded bg-red-600 w-32"
            onPress={async () => {
              try {
                await settingsApi.updateSettings(
                  settings.user_id,
                  { is_login: false, token: '', token_expires: '' } as any,
                  settings.token
                );
              } catch {}
              dispatch(setIsLogin(false));
              dispatch(setToken({ token: '', token_expires: undefined as any }));
            }}
          >
            <Text className="text-white text-center">Logout</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
