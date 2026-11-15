import { Tabs } from 'expo-router';
import React from 'react';
import { Feather } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { DesignSystem } from '@/constants/designSystem';

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colorScheme === 'dark' ? DesignSystem.colors.ui.dark.bg : DesignSystem.colors.ui.light.bg,
          borderTopColor: colorScheme === 'dark' ? DesignSystem.colors.ui.dark.border : DesignSystem.colors.ui.light.border,
          borderTopWidth: 1,
          height: DesignSystem.layout.tabBarHeight,
        },
        tabBarActiveTintColor: DesignSystem.colors.accent.primary,
        tabBarInactiveTintColor: colorScheme === 'dark' ? DesignSystem.colors.ui.dark.textMuted : DesignSystem.colors.ui.light.textMuted,
        tabBarLabelStyle: {
          fontSize: DesignSystem.typography.size.micro,
          fontWeight: DesignSystem.typography.weight.medium,
          textTransform: 'uppercase',
          letterSpacing: DesignSystem.typography.letterSpacing.micro,
        },
        tabBarIconStyle: {
          marginTop: 4,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <Feather name="home" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Txs',
          tabBarIcon: ({ color }) => <Feather name="list" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="accounts"
        options={{
          title: 'Accounts',
          tabBarIcon: ({ color }) => <Feather name="credit-card" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="debts"
        options={{
          title: 'Debts',
          tabBarIcon: ({ color }) => <Feather name="dollar-sign" size={20} color={color} />,
        }}
      />
      <Tabs.Screen
        name="tools"
        options={{
          title: 'Tools',
          tabBarIcon: ({ color }) => <Feather name="grid" size={20} color={color} />,
        }}
      />
    </Tabs>
  );
}