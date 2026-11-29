import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { NotificationDto, OperationsReportSummaryDto } from '@scribble-it/types';
import { useMobileAuth } from '../../src/context/MobileAuthContext';
import { formatMobileApiError } from '../../src/services/mobileApiClient';
import { useMobileTheme } from '../../src/theme/brandTheme';
import { useResponsiveLayout } from '../../src/theme/responsive';
import { StatusBadge } from '../../src/components/StatusBadge';

export default function AndroidOverviewScreen() {
  const palette = useMobileTheme();
  const layout = useResponsiveLayout();
  const router = useRouter();
  const {
    apiClient,
    session,
    me,
    activeOrganization,
    rbac,
    hasScope,
    isModuleEnabled,
    isOffline,
    offlineStore,
    pendingSyncCount,
    isSyncing,
    syncPendingMutations,
  } = useMobileAuth();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState<OperationsReportSummaryDto | null>(null);
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);
  const [cachedAt, setCachedAt] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    const orgId = session?.backendOrganizationId || me?.organization_id;
    setErrorMsg(null);

    if (orgId && offlineStore) {
      const [cachedSummary, cachedNotifs] = await Promise.all([
        offlineStore.loadOrgCache<OperationsReportSummaryDto>(orgId, 'dashboard_summary'),
        offlineStore.loadOrgCache<NotificationDto[]>(orgId, 'dashboard_notifications'),
      ]);
      if (cachedSummary) {
        setSummary(cachedSummary.data);
        setCachedAt(cachedSummary.savedAt);
      }
      if (cachedNotifs) {
        setNotifications(cachedNotifs.data);
      }
    }

    if (!apiClient || isOffline) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const [reportRes, notifRes] = await Promise.allSettled([
        apiClient.operations.getReportSummary(),
        apiClient.operations.listNotifications(false),
      ]);

      if (reportRes.status === 'fulfilled') {
        setSummary(reportRes.value);
        setCachedAt(null);
        if (orgId && offlineStore) {
          await offlineStore.saveOrgCache(orgId, 'dashboard_summary', reportRes.value);
        }
      }
      if (notifRes.status === 'fulfilled') {
        setNotifications(notifRes.value);
        if (orgId && offlineStore) {
          await offlineStore.saveOrgCache(orgId, 'dashboard_notifications', notifRes.value);
        }
      }
      if (reportRes.status === 'rejected' && notifRes.status === 'rejected' && !summary) {
        setErrorMsg(formatMobileApiError(reportRes.reason, 'Failed to load dashboard data.'));
      }
    } catch (err) {
      if (!summary) {
        setErrorMsg(formatMobileApiError(err, 'Failed to load overview metrics.'));
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiClient, isOffline, session?.backendOrganizationId, me?.organization_id, offlineStore]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleMarkNotificationRead = async (notifId: string) => {
    if (!apiClient || isOffline) return;
    try {
      const updated = await apiClient.operations.markNotificationRead(notifId);
      setNotifications(prev => prev.map(n => (n.id === notifId ? updated : n)));
    } catch {
      // Ignore transient mark-read failures
    }
  };

  if (loading && !summary) {
    return (
      <View style={[styles.centered, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <ScrollView
      style={{ backgroundColor: palette.background }}
      contentContainerStyle={[
        styles.container,
        {
          paddingHorizontal: layout.horizontalPadding,
          maxWidth: layout.contentMaxWidth,
          width: '100%',
          alignSelf: 'center',
        },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            void loadDashboard();
          }}
          tintColor={palette.primary}
        />
      }
    >
      {/* Active Session & Organization Header Card */}
      <View style={[styles.card, { backgroundColor: palette.navy, borderColor: palette.border }]}>
        <View style={styles.rowBetween}>
          <Text style={styles.orgName}>
            {activeOrganization?.name || me?.organization_name || 'Active Tenant'}
          </Text>
          <StatusBadge label={rbac.clearanceLabel} tone="info" />
        </View>
        <Text style={styles.userSubtext}>
          {session?.name} ({session?.email})
        </Text>
        <Text style={styles.metaText}>
          RBAC: {rbac.totalAccessibleModules} enabled modules · Permission source:{' '}
          {rbac.permissionSource}
        </Text>
        {cachedAt && isOffline && (
          <Text style={styles.cachedText}>
            Showing cached snapshot saved at {new Date(cachedAt).toLocaleTimeString()}
          </Text>
        )}
      </View>

      {pendingSyncCount > 0 && (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.warning }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
              Offline Outbox ({pendingSyncCount} pending)
            </Text>
            <Pressable
              disabled={isOffline || isSyncing}
              onPress={() => void syncPendingMutations()}
              style={[
                styles.syncBtn,
                {
                  backgroundColor: isOffline ? palette.border : palette.primary,
                  opacity: isSyncing ? 0.65 : 1,
                },
              ]}
            >
              <Text style={styles.actionBtnWhiteText}>
                {isSyncing ? 'Syncing...' : isOffline ? 'Waiting Online' : 'Sync Now'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {errorMsg && (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.danger }]}>
          <Text style={{ color: palette.danger, fontSize: 13 }}>{errorMsg}</Text>
        </View>
      )}

      {/* Metrics Strip */}
      {summary && (
        <View style={styles.metricsGrid}>
          {[
            { label: 'Incidents', value: String(summary.incidents_total) },
            { label: 'Open', value: String(summary.incidents_open) },
            { label: 'Requests', value: String(summary.requests_total) },
            { label: 'Changes', value: String(summary.changes_total) },
          ].map(metric => (
            <View
              key={metric.label}
              style={[
                styles.metricBox,
                {
                  width: layout.metricBoxWidth,
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text style={[styles.metricValue, { color: palette.textPrimary }]}>
                {metric.value}
              </Text>
              <Text style={[styles.metricLabel, { color: palette.textMuted }]}>
                {metric.label}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Quick Actions */}
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create New Incident"
            onPress={() => router.push('/create-incident')}
            style={[styles.actionBtn, { backgroundColor: palette.primary }]}
          >
            <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
            <Text style={styles.actionBtnWhiteText}>New Incident</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Create Service Request"
            onPress={() => router.push('/create-request')}
            style={[
              styles.actionBtn,
              {
                backgroundColor: palette.background,
                borderWidth: 1,
                borderColor: palette.primary,
              },
            ]}
          >
            <Ionicons name="cart-outline" size={18} color={palette.primary} />
            <Text style={[styles.actionBtnText, { color: palette.primary }]}>New Request</Text>
          </Pressable>

          {session?.portalType !== 'end_user' &&
            isModuleEnabled('changes') &&
            hasScope('incidents:write') && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Create Change Request"
                onPress={() => router.push('/create-change')}
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: palette.background,
                    borderWidth: 1,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Ionicons name="git-branch-outline" size={18} color={palette.textPrimary} />
                <Text style={[styles.actionBtnText, { color: palette.textPrimary }]}>New Change</Text>
              </Pressable>
            )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open ITSM Queues"
            onPress={() => router.push('/(tabs)/itsm')}
            style={[
              styles.actionBtn,
              {
                backgroundColor: palette.background,
                borderWidth: 1,
                borderColor: palette.border,
              },
            ]}
          >
            <Ionicons name="list-outline" size={18} color={palette.textPrimary} />
            <Text style={[styles.actionBtnText, { color: palette.textPrimary }]}>ITSM Queues</Text>
          </Pressable>

          {hasScope('assets:read') && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Search CMDB and Records"
              onPress={() => router.push('/(tabs)/cmdb')}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: palette.background,
                  borderWidth: 1,
                  borderColor: palette.border,
                },
              ]}
            >
              <Ionicons name="search-outline" size={18} color={palette.textPrimary} />
              <Text style={[styles.actionBtnText, { color: palette.textPrimary }]}>CMDB &amp; Search</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Notifications Feed */}
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            Operational Alerts ({unreadCount} unread)
          </Text>
          <Ionicons name="notifications-outline" size={18} color={palette.textMuted} />
        </View>

        {notifications.length === 0 ? (
          <Text style={[styles.emptyText, { color: palette.textMuted }]}>
            No operational alerts queued right now.
          </Text>
        ) : (
          notifications.slice(0, 8).map(item => (
            <Pressable
              key={item.id}
              onPress={() => handleMarkNotificationRead(item.id)}
              style={[
                styles.notifRow,
                {
                  borderColor: palette.border,
                  backgroundColor: item.is_read ? palette.background : palette.surfaceElevated,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.notifTitle, { color: palette.textPrimary }]}>
                  {item.title}
                </Text>
                <StatusBadge
                  label={item.is_read ? 'Read' : item.category}
                  tone={
                    item.is_read
                      ? 'neutral'
                      : item.category === 'sla_breach' || item.category === 'security'
                      ? 'danger'
                      : 'info'
                  }
                />
              </View>
              <Text style={[styles.notifBody, { color: palette.textSecondary }]}>
                {item.message}
              </Text>
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { paddingVertical: 16, gap: 14, paddingBottom: 32 },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 15,
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  orgName: { fontSize: 17, fontWeight: '800', color: '#F5F8FF', flex: 1 },
  userSubtext: { fontSize: 13, color: '#D4DFEE' },
  metaText: { fontSize: 11, color: '#B0C2DC' },
  cachedText: { fontSize: 11, color: '#FBBF24' },
  syncBtn: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    gap: 4,
  },
  metricValue: { fontSize: 22, fontWeight: '800' },
  metricLabel: { fontSize: 12, fontWeight: '600' },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  actionsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 8,
  },
  actionBtnWhiteText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  actionBtnText: { fontSize: 13, fontWeight: '700' },
  emptyText: { fontSize: 13 },
  notifRow: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 11,
    gap: 4,
  },
  notifTitle: { fontSize: 13, fontWeight: '700', flex: 1 },
  notifBody: { fontSize: 12, lineHeight: 17 },
});
