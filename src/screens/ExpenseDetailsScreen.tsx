import React from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, Platform, Modal } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../store/store';
import { selectExpenseById, fetchExpensesAsync, updateExpenseAsync } from '../store/expensesSlice';
import type { Category } from '../types';
import { CategoryOptions } from '../types';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useQueryClient } from '@tanstack/react-query';
import { expensesKeys } from '../query/expenses';

type ExpenseDetailsRoute = RouteProp<RootStackParamList, 'ExpenseDetails'>;

export default function ExpenseDetailsScreen() {
  const route = useRoute<ExpenseDetailsRoute>();
  const { id } = route.params;
  const dispatch = useDispatch<AppDispatch>();
  const expense = useSelector((s: RootState) => selectExpenseById(s, isNaN(Number(id)) ? id : Number(id)));
  const settings = useSelector((s: RootState) => s.settings);
  const qc = useQueryClient();
  const [loading, setLoading] = React.useState(!expense);
  const [editing, setEditing] = React.useState(false);

  const [title, setTitle] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [category, setCategory] = React.useState<Category | ''>('');
  const [date, setDate] = React.useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = React.useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = React.useState(false);

  React.useEffect(() => {
    if (!expense) {
      dispatch(fetchExpensesAsync()).finally(() => setLoading(false));
    } else {
      setLoading(false);
      setTitle(expense.title);
      setAmount(String(expense.amount));
      setCategory((expense.category as Category) ?? '');
      setDate(new Date(expense.date));
    }
  }, [expense, dispatch]);

  const onSave = async () => {
    const parsed = parseFloat(amount);
    if (!title.trim() || !amount || Number.isNaN(parsed) || parsed <= 0) return;
    const uid = Number(settings.user_id);
    await dispatch(
      updateExpenseAsync({
        id: isNaN(Number(id)) ? id : Number(id),
        changes: {
          title: title.trim(),
          amount: parsed,
          category: category || undefined,
          date: date.toISOString(),
          user_id: Number.isFinite(uid) ? uid : 0,
        },
      })
    ).unwrap();
    await qc.invalidateQueries({ queryKey: expensesKeys.list(Number.isFinite(uid) ? uid : 0) });
    await qc.invalidateQueries({ queryKey: expensesKeys.all });
    setEditing(false);
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f6f6f6' }}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      </SafeAreaView>
    );
  }

  if (!expense) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f6f6f6' }}>
        <View className="flex-1 items-center justify-center p-6">
          <Text className="text-base font-semibold">Expense not found</Text>
          <Text className="text-sm text-gray-500 mt-2">ID: {String(id)}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f6f6f6' }}>
      <View className="p-6 gap-3">
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-xl font-semibold">Expense Details</Text>
          <Pressable className="px-3 py-2 rounded bg-green-600" onPress={() => setEditing((v) => !v)}>
            <Text className="text-white font-medium">{editing ? 'Cancel' : 'Edit'}</Text>
          </Pressable>
        </View>

        {!editing ? (
          <View className="gap-2">
            <Text className="text-base">Title: {expense.title}</Text>
            <Text className="text-base">Amount: ${expense.amount}</Text>
            <Text className="text-base">Category: {expense.category ?? '-'}</Text>
            <Text className="text-base">Date: {new Date(expense.date).toLocaleDateString()}</Text>
          </View>
        ) : (
          <View>
            <Text className="text-sm text-gray-600 mb-2">Title</Text>
            <TextInput value={title} onChangeText={setTitle} className="border border-gray-300 rounded px-3 py-2 mb-3" />

            <TextInput className="text-sm text-gray-600 mb-2">Amount</TextInput>
            <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" className="border border-gray-300 rounded px-3 py-2 mb-3" />

            <Text className="text-sm text-gray-600 mb-2">Category</Text>
            <Pressable className="border border-gray-300 rounded px-3 py-2 mb-3" onPress={() => setShowCategoryPicker(true)}>
              <Text className={category ? 'text-base' : 'text-base text-gray-400'}>{category || 'Select a category'}</Text>
            </Pressable>
            <Modal visible={showCategoryPicker} transparent animationType="fade" onRequestClose={() => setShowCategoryPicker(false)}>
              <View className="flex-1 items-center justify-center bg-black/40">
                <View className="bg-white w-11/12 rounded p-3">
                  <Text className="text-base font-semibold mb-2">Choose Category</Text>
                  <View className="border border-gray-300 rounded mb-3">
                    <Picker selectedValue={category} onValueChange={(val: Category | '') => setCategory(val)}>
                      <Picker.Item label="Select a category" value="" />
                      {CategoryOptions.map((c) => (
                        <Picker.Item key={c} label={c} value={c} />
                      ))}
                    </Picker>
                  </View>
                  <View className="flex-row justify-end gap-3">
                    <Pressable className="px-4 py-2" onPress={() => setShowCategoryPicker(false)}>
                      <Text className="text-blue-600">Done</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </Modal>

            <Text className="text-sm text-gray-600 mb-2">Date</Text>
            <Pressable className="rounded px-3 py-2 bg-blue-600 mb-4" onPress={() => setShowDatePicker(true)}>
              <Text className="text-white text-center">{date.toLocaleDateString()} (Change)</Text>
            </Pressable>
            {Platform.OS === 'android' && showDatePicker && (
              <DateTimePicker
                value={date}
                mode="date"
                display="calendar"
                onChange={(_, d) => {
                  setShowDatePicker(false);
                  if (d) setDate(d);
                }}
              />
            )}
            {Platform.OS === 'ios' && (
              <Modal visible={showDatePicker} transparent animationType="fade" onRequestClose={() => setShowDatePicker(false)}>
                <View className="flex-1 items-center justify-center bg-black/40">
                  <View className="bg-white w-11/12 rounded p-3">
                    <Text className="text-base font-semibold mb-2">Choose Date</Text>
                    <View className="border border-gray-300 rounded mb-3 p-2">
                      <DateTimePicker value={date} mode="date" display="spinner" onChange={(_, d) => d && setDate(d)} />
                    </View>
                    <View className="flex-row justify-end gap-3">
                      <Pressable className="px-4 py-2" onPress={() => setShowDatePicker(false)}>
                        <Text className="text-blue-600">Done</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </Modal>
            )}

            <Pressable className="rounded px-4 py-3 bg-green-600" onPress={onSave}>
              <Text className="text-white font-semibold text-center">Save</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}
