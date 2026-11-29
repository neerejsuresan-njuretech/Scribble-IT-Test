import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMobileAuth } from '../../src/context/MobileAuthContext';
import { useMobileTheme } from '../../src/theme/brandTheme';

export default function AndroidTabsLayout() {
  const palette = useMobileTheme();
  const { hasScope, isModuleEnabled, session } = useMobileAuth();

  const canSeeCmdb =
    session?.portalType !== 'end_user' &&
    (hasScope('assets:read') || hasScope('incidents:read')) &&
    isModuleEnabled('assets');

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: palette.navy },
        headerTintColor: '#F5F8FF',
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: palette.accentCyan,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: {
          backgroundColor: palette.navy,
          borderTopColor: palette.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Overview',
          tabBarLabel: 'Overview',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="speedometer-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="itsm"
        options={{
          title: 'ITSM Operations',
          tabBarLabel: 'ITSM',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="layers-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="cmdb"
        options={{
          title: 'CMDB & Search',
          tabBarLabel: 'CMDB',
          href: canSeeCmdb ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="hardware-chip-outline" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Governance & Account',
          tabBarLabel: 'Account',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="shield-checkmark-outline" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}
