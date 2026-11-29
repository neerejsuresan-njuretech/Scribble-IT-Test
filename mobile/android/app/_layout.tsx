import React, { useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MobileAuthProvider, useMobileAuth } from '../src/context/MobileAuthContext';
import { OfflineBanner } from '../src/components/OfflineBanner';
import { useMobileTheme, SCRIBBLE_IT_BRAND } from '../src/theme/brandTheme';

const RootNavigatorGuard: React.FC = () => {
  const {
    isBootstrapping,
    session,
    isOffline,
    isBiometricLocked,
    unlockWithBiometrics,
    signOut,
    pendingSyncCount,
    isSyncing,
    syncPendingMutations,
  } = useMobileAuth();
  const segments = useSegments();
  const router = useRouter();
  const palette = useMobileTheme();
  const [unlockError, setUnlockError] = useState<string | null>(null);

  useEffect(() => {
    if (isBootstrapping) return;
    const inAuthGroup = segments[0] === '(auth)';

    if (!session?.isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (session?.isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isBootstrapping, session, segments, router]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (segments[0] === '(auth)' || isBiometricLocked) {
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [segments, isBiometricLocked]);

  if (isBootstrapping) {
    return (
      <View style={[styles.splash, { backgroundColor: palette.navy }]}>
        <ActivityIndicator size="large" color={palette.accentCyan} />
        <Text style={styles.splashTitle}>{SCRIBBLE_IT_BRAND.productName}</Text>
        <Text style={styles.splashSubtitle}>Verifying encrypted session...</Text>
      </View>
    );
  }

  if (session?.isAuthenticated && isBiometricLocked) {
    return (
      <View style={[styles.splash, { backgroundColor: palette.navy, padding: 24 }]}>
        <Ionicons name="finger-print-outline" size={58} color={palette.accentCyan} />
        <Text style={styles.splashTitle}>{SCRIBBLE_IT_BRAND.productName} Locked</Text>
        <Text style={[styles.splashSubtitle, { textAlign: 'center', maxWidth: 320 }]}>
          Verify your Android biometrics to resume the session for {session.email}.
        </Text>
        {unlockError && (
          <Text style={{ color: '#FCA5A5', fontSize: 12, textAlign: 'center' }}>
            {unlockError}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Unlock with Biometrics"
          onPress={async () => {
            setUnlockError(null);
            const res = await unlockWithBiometrics();
            if (!res.ok) {
              setUnlockError(res.error || 'Verification cancelled.');
            }
          }}
          style={[styles.lockBtn, { backgroundColor: palette.primary }]}
        >
          <Ionicons name="lock-open-outline" size={18} color="#FFFFFF" />
          <Text style={styles.lockBtnText}>Unlock with Biometrics</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign Out and Switch Account"
          onPress={() => void signOut()}
          style={[styles.lockSecondaryBtn, { borderColor: '#3B5274' }]}
        >
          <Text style={{ color: '#D4DFEE', fontSize: 13, fontWeight: '600' }}>
            Sign Out &amp; Clear Session
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <OfflineBanner
        visible={isOffline}
        pendingSyncCount={pendingSyncCount}
        isSyncing={isSyncing}
        onSyncPress={() => void syncPendingMutations()}
      />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: palette.navy },
          headerTintColor: '#F5F8FF',
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: palette.background },
        }}
      >
        <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="create-incident"
          options={{ title: 'Create Incident', presentation: 'modal' }}
        />
        <Stack.Screen
          name="create-request"
          options={{ title: 'New Service Request', presentation: 'modal' }}
        />
        <Stack.Screen
          name="create-change"
          options={{ title: 'Create Change Request', presentation: 'modal' }}
        />
        <Stack.Screen
          name="record/[kind]/[id]"
          options={{ title: 'Record Details' }}
        />
      </Stack>
    </View>
  );
};

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <MobileAuthProvider>
        <RootNavigatorGuard />
      </MobileAuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  splashTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F5F8FF',
    letterSpacing: 0.6,
  },
  splashSubtitle: {
    fontSize: 13,
    color: '#B0C2DC',
  },
  lockBtn: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 13,
  },
  lockBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  lockSecondaryBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
});
