import React from "react";
import { View, Text, FlatList, Pressable } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { RootStackParamList } from "../navigation/AppNavigator";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Expense, Category } from '../types';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '../store/store';
import { deleteExpenseAsync } from '../store/expensesSlice';
import { useQueryClient } from '@tanstack/react-query';
import { expensesKeys } from '../query/expenses';
// Note: fetching is triggered in HomeScreen; this component only renders the list

type Nav = StackNavigationProp<RootStackParamList>;

export default function ExpenseItem ({ items }: { items: Expense[] }){
    const dispatch = useDispatch<AppDispatch>();
    const qc = useQueryClient();
    const userId = useSelector((state: RootState) => state.settings.user_id);
    const navigation = useNavigation<Nav>();

    const handleDelete = async (id: Expense['id']) => {
      try {
        await dispatch(deleteExpenseAsync(id)).unwrap();
        const parsed = Number(userId);
        const uid = Number.isFinite(parsed) && String(userId).length > 0 ? parsed : 0;
        await qc.invalidateQueries({ queryKey: expensesKeys.list(uid) });
        await qc.invalidateQueries({ queryKey: expensesKeys.all });
      } catch (err) {
        console.warn('[ExpenseItem] delete failed', err);
      }
    };

    const rightActions = (id: Expense['id']) => (
      <Pressable
        accessibilityLabel="Delete expense"
        onPress={() => handleDelete(id)}
        className="bg-red-600 justify-center items-center px-4"
        style={{ width: 96 }}
      >
        <Text className="text-white font-semibold">Delete</Text>
      </Pressable>
    );

    const renderItem = ({ item }: { item: Expense }) => (
      <Swipeable renderRightActions={() => rightActions(item.id)} overshootRight={false}>
        <Pressable
          className="flex-row items-center justify-between p-4 border-b border-gray-100 bg-white"
          onPress={() => navigation.navigate('ExpenseDetails', { id: String(item.id) })}
        >
          <View className="flex-1 pr-3">
            <Text className="text-base font-medium" numberOfLines={1}>{item.title}</Text>
            <Text className="text-xs text-gray-500 mt-1" numberOfLines={1}>{new Date(item.date).toLocaleDateString()}</Text>
          </View>
          <Text className="text-base font-semibold text-green-700">${item.amount}</Text>
        </Pressable>
      </Swipeable>
    );

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }} edges={['left', 'right', 'top', 'bottom']}>
            <FlatList
                data={items}
                keyExtractor={(item) => String(item.id)}
                renderItem={renderItem}
                contentContainerStyle={{ paddingBottom: 24 }}
                />
        </SafeAreaView>
    );
}
