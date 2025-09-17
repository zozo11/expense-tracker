import * as React from 'react';
import { View, Text, TextInput, Pressable, Alert, Platform, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../store/store';
import { addExpenseAsync } from '../store/expensesSlice';
import { useNavigation } from '@react-navigation/native';
import type { Category } from '../types';
import { CategoryOptions } from '../types';
import { Picker } from '@react-native-picker/picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useQueryClient } from '@tanstack/react-query';
import { expensesKeys } from '../query/expenses';

export default function AddExpenseScreen() {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation();
  const settings = useSelector((state: RootState) => state.settings);
  const qc = useQueryClient();

  const [title, setTitle] = React.useState('');
  const [amount, setAmount] = React.useState('');
  const [category, setCategory] = React.useState<Category | ''>('');
  const [submitting, setSubmitting] = React.useState(false);
  const [date, setDate] = React.useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = React.useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = React.useState(false);

  const onSubmit = async () => {
    const parsedAmount = parseFloat(amount);
    if (!title.trim()) {
      Alert.alert('Validation', 'Title is required');
      return;
    }
    if (!amount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Validation', 'Amount must be a positive number');
      return;
    }
    setSubmitting(true);
    try {
      // Default to 'Other' if user didn't choose a category
      const cat: Category = (category? (category as Category) : 'Other');
      const uid = Number(settings.user_id);
      await dispatch(
        addExpenseAsync({
          title: title.trim(),
          amount: parsedAmount,
          category: cat,
          date: date.toISOString(),
          user_id: Number.isFinite(uid) ? uid : 0,
        })
      ).unwrap();
      // Invalidate React Query cache so HomeScreen list refreshes on return
      await qc.invalidateQueries({ queryKey: expensesKeys.list(Number.isFinite(uid) ? uid : 0) });
      await qc.invalidateQueries({ queryKey: expensesKeys.all });
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', 'Failed to add expense. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#f6f6f6' }}>
      <View className="flex-1 p-6">
        <Text className="text-sm text-gray-600 mb-2">Title</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="e.g. Coffee"
          className="border border-gray-300 rounded px-3 py-2 mb-4"
        />

        <Text className="text-sm text-gray-600 mb-2">Amount</Text>
        <TextInput
          value={amount}
          onChangeText={setAmount}
          placeholder="e.g. 3.50"
          keyboardType="decimal-pad"
          className="border border-gray-300 rounded px-3 py-2 mb-4"
        />

        <Text className="text-sm text-gray-600 mb-2">Category (optional)</Text>
        <Pressable
          className="border border-gray-300 rounded px-3 py-2 mb-3"
          onPress={() => setShowCategoryPicker(true)}
        >
          <Text className={category ? 'text-base' : 'text-base text-gray-400'}>
            {category || 'Select a category'}
          </Text>
        </Pressable>
        <Modal visible={showCategoryPicker} transparent animationType="fade" onRequestClose={() => setShowCategoryPicker(false)}>
          <View className="flex-1 items-center justify-center bg-black/40">
            <View className="bg-white w-11/12 rounded p-3">
              <Text className="text-base font-semibold mb-2">Choose Category</Text>
              <View className="border border-gray-300 rounded mb-3">
                <Picker
                  selectedValue={category}
                  onValueChange={(val: Category | '') => setCategory(val)}
                  itemStyle={{fontSize:16}}
                >
                  <Picker.Item label="Select a category" value="" />
                  {CategoryOptions.map((c) => (
                    <Picker.Item key={c} label={c} value={c}/>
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
        <Pressable
          className="rounded px-3 py-2 bg-green-900 mb-4"
          onPress={() => setShowDatePicker(true)}
        >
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
                  <DateTimePicker
                    value={date}
                    mode="date"
                    display="spinner"
                    onChange={(_, d) => d && setDate(d)}
                  />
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

        <Pressable
          disabled={submitting}
          onPress={onSubmit}
          className={`rounded px-4 py-3 ${submitting ? 'bg-gray-400' : 'bg-green-600'}`}
        >
          <Text className="text-white font-semibold text-center">{submitting ? 'Submitting...' : 'Save Expense'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
