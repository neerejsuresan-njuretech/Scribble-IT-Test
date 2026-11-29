import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMobileTheme } from '../theme/brandTheme';

interface OfflineBannerProps {
  visible: boolean;
  pendingSyncCount?: number;
  isSyncing?: boolean;
  onSyncPress?: () => void;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  visible,
  pendingSyncCount = 0,
  isSyncing = false,
  onSyncPress,
}) => {
  const palette = useMobileTheme();
  if (!visible && pendingSyncCount === 0 && !isSyncing) return null;

  if (visible) {
    return (
      <View
        accessibilityRole="alert"
        style={[styles.banner, { backgroundColor: palette.warning }]}
      >
        <Ionicons name="cloud-offline-outline" size={16} color="#071426" />
        <Text style={styles.offlineText}>
          Offline mode — cached data readable
          {pendingSyncCount > 0
            ? `; ${pendingSyncCount} action${pendingSyncCount === 1 ? '' : 's'} queued for sync.`
            : '; new incidents/notes queue automatically.'}
        </Text>
      </View>
    );
  }

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.banner,
        { backgroundColor: palette.surfaceElevated, borderBottomWidth: 1, borderBottomColor: palette.border },
      ]}
    >
      {isSyncing ? (
        <ActivityIndicator size="small" color={palette.primary} />
      ) : (
        <Ionicons name="sync-outline" size={16} color={palette.primary} />
      )}
      <Text style={[styles.syncText, { color: palette.textPrimary }]}>
        {isSyncing
          ? `Synchronizing ${pendingSyncCount} offline action${pendingSyncCount === 1 ? '' : 's'}...`
          : `${pendingSyncCount} queued offline action${pendingSyncCount === 1 ? '' : 's'} ready to sync.`}
      </Text>
      {!isSyncing && onSyncPress && (
        <Pressable
          accessibilityRole="button"
          onPress={onSyncPress}
          style={[styles.syncBtn, { backgroundColor: palette.primary }]}
        >
          <Text style={styles.syncBtnText}>Sync Now</Text>
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  offlineText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#071426',
  },
  syncText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  syncBtn: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  syncBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
