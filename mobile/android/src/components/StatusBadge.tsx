import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useMobileTheme } from '../theme/brandTheme';

interface StatusBadgeProps {
  label: string;
  tone?: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, tone = 'neutral' }) => {
  const palette = useMobileTheme();

  const colorMap: Record<NonNullable<StatusBadgeProps['tone']>, string> = {
    info: palette.info,
    success: palette.success,
    warning: palette.warning,
    danger: palette.danger,
    neutral: palette.textMuted,
  };

  const accent = colorMap[tone];

  return (
    <View
      style={[
        styles.badge,
        {
          borderColor: accent,
          backgroundColor: palette.surfaceElevated,
        },
      ]}
    >
      <Text style={[styles.label, { color: accent }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
});
