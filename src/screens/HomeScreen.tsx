import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import type { RootState } from '../store/store';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import ExpenseItem from '../components/ExpenseItem';
import { useExpenses } from '../query/expenses';

type Nav = StackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const settings = useSelector((state: RootState) => state.settings);
  console.log(settings)
  const { data: expenses = [] } = useExpenses(settings.user_id);
  console.log(expenses)
  const goAdd = () => {
    navigation.navigate('AddExpense');
  };


  if (!expenses || expenses.length === 0) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }} edges={['left', 'right']}>
        <View className="flex-1 items-center justify-center bg-grey-100">
          <Text className="text-lg font-semibold mb-2">No expenses yet</Text>
          <Text className="text-sm text-gray-500 mb-4">You can add your first expense now.</Text>
          <Pressable className="px-4 py-2 rounded bg-green-600" onPress={goAdd}>
            <Text className="text-white font-medium">Add Expense</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#ffffff' }} edges={['left', 'right']}>
      <View className="flex-1">
        <ExpenseItem items={expenses} />
        <View className="absolute bottom-6 right-6">
          <Pressable
            accessibilityLabel="Add expense"
            className="rounded-full bg-green-600 px-5 py-3 shadow"
            onPress={goAdd}
          >
            <Text className="text-white font-semibold">+ Add</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
