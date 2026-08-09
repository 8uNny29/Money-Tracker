import { View, ScrollView, TouchableOpacity, Text, Alert } from 'react-native';
import { useState } from 'react';
import { Screen } from '@/src/components/Screen';
import { ThemedText } from '@/src/components/ThemedText';
import { Input } from '@/src/components/Input';
import { formatCurrency } from '@/src/utils/formatters';
import { calculateBudgetAllocation } from '@/src/utils/calculations';
import { Feather } from '@expo/vector-icons';

export default function BudgetCalculatorScreen() {
  const [income, setIncome] = useState('');
  const [needsPercent, setNeedsPercent] = useState('50');
  const [wantsPercent, setWantsPercent] = useState('30');
  const [savingsPercent, setSavingsPercent] = useState('20');

  const incomeNum = parseFloat(income) || 0;
  const needs = parseFloat(needsPercent) || 0;
  const wants = parseFloat(wantsPercent) || 0;
  const savings = parseFloat(savingsPercent) || 0;

  const total = needs + wants + savings;
  const isValid = total === 100;

  const allocation = calculateBudgetAllocation(incomeNum, needs, wants, savings);

  const presets = [
    { name: '50/30/20', needs: 50, wants: 30, savings: 20 },
    { name: '70/20/10', needs: 70, wants: 20, savings: 10 },
    { name: '60/20/20', needs: 60, wants: 20, savings: 20 },
  ];

  const applyPreset = (preset: typeof presets[0]) => {
    setNeedsPercent(preset.needs.toString());
    setWantsPercent(preset.wants.toString());
    setSavingsPercent(preset.savings.toString());
  };

  return (
    <Screen scroll scrollProps={{ contentContainerStyle: { padding: 16 } }} edges={['bottom']} keyboardAvoiding>
      <ThemedText variant="title" className="mb-4">
        Budget Calculator
      </ThemedText>

      <Input
        label="Monthly Income"
        value={income}
        onChangeText={setIncome}
        keyboardType="numeric"
        placeholder="0"
      />

      {/* Presets */}
      <ThemedText variant="body" className="mb-2 font-medium">
        Quick Presets
      </ThemedText>
      <View className="flex-row mb-4">
        {presets.map((preset) => (
          <TouchableOpacity
            key={preset.name}
            onPress={() => applyPreset(preset)}
            className="flex-1 py-2 bg-gray-300 dark:bg-gray-700 rounded-lg mr-2"
          >
            <Text className="text-center text-gray-700 dark:text-gray-300 font-semibold">
              {preset.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Custom Allocation */}
      <ThemedText variant="subtitle" className="mb-3">
        Custom Allocation
      </ThemedText>

      <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-4">
        <View className="mb-4">
          <View className="flex-row justify-between mb-2">
            <ThemedText variant="body">Needs (Housing, Food, Bills)</ThemedText>
            <Input
              value={needsPercent}
              onChangeText={setNeedsPercent}
              keyboardType="numeric"
              className="w-20 text-right"
              style={{ marginBottom: 0 }}
            />
          </View>
          <View className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <View
              className="h-full bg-red-600"
              style={{ width: `${Math.min(needs, 100)}%` }}
            />
          </View>
        </View>

        <View className="mb-4">
          <View className="flex-row justify-between mb-2">
            <ThemedText variant="body">Wants (Entertainment, Shopping)</ThemedText>
            <Input
              value={wantsPercent}
              onChangeText={setWantsPercent}
              keyboardType="numeric"
              className="w-20 text-right"
              style={{ marginBottom: 0 }}
            />
          </View>
          <View className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <View
              className="h-full bg-yellow-600"
              style={{ width: `${Math.min(wants, 100)}%` }}
            />
          </View>
        </View>

        <View>
          <View className="flex-row justify-between mb-2">
            <ThemedText variant="body">Savings & Debt</ThemedText>
            <Input
              value={savingsPercent}
              onChangeText={setSavingsPercent}
              keyboardType="numeric"
              className="w-20 text-right"
              style={{ marginBottom: 0 }}
            />
          </View>
          <View className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <View
              className="h-full bg-green-600"
              style={{ width: `${Math.min(savings, 100)}%` }}
            />
          </View>
        </View>

        <View className="flex-row justify-between mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <ThemedText variant="body" className="font-bold">
            Total
          </ThemedText>
          <ThemedText
            variant="body"
            className={`font-bold ${
              isValid ? 'text-green-600' : 'text-red-600'
            }`}
          >
            {total.toFixed(0)}%
          </ThemedText>
        </View>

        {!isValid && (
          <View className="flex-row items-center mt-2 bg-red-100 dark:bg-red-900/20 p-2 rounded">
            <Feather name="alert-circle" size={16} color="#DC2626" />
            <ThemedText variant="caption" className="ml-2 text-red-600 dark:text-red-400">
              Total must equal 100%
            </ThemedText>
          </View>
        )}
      </View>

      {/* Results */}
      {isValid && incomeNum > 0 && (
        <View className="bg-white dark:bg-gray-800 p-4 rounded-lg mb-4">
          <ThemedText variant="subtitle" className="mb-3">
            Your Budget
          </ThemedText>

          <View className="mb-3 p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <ThemedText variant="caption" className="text-red-800 dark:text-red-300">
              Needs ({needs}%)
            </ThemedText>
            <ThemedText variant="title" className="text-red-600 dark:text-red-400 font-bold">
              {formatCurrency(allocation.needs)}
            </ThemedText>
          </View>

          <View className="mb-3 p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <ThemedText variant="caption" className="text-yellow-800 dark:text-yellow-300">
              Wants ({wants}%)
            </ThemedText>
            <ThemedText variant="title" className="text-yellow-600 dark:text-yellow-400 font-bold">
              {formatCurrency(allocation.wants)}
            </ThemedText>
          </View>

          <View className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <ThemedText variant="caption" className="text-green-800 dark:text-green-300">
              Savings & Debt ({savings}%)
            </ThemedText>
            <ThemedText variant="title" className="text-green-600 dark:text-green-400 font-bold">
              {formatCurrency(allocation.savings)}
            </ThemedText>
          </View>
        </View>
      )}
    </Screen>
  );
}