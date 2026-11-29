import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type {
  AuditLogDto,
  IamMemberDto,
  IamRoleDto,
  ManagedDeviceDto,
  PlatformSettingDto,
  UserSessionDto,
} from '@scribble-it/types';
import { useMobileAuth } from '../../src/context/MobileAuthContext';
import {
  ANDROID_APP_ID,
  ANDROID_APP_VERSION,
  formatMobileApiError,
} from '../../src/services/mobileApiClient';
import {
  SCRIBBLE_IT_BRAND,
  type ThemePreferenceMode,
  useMobileTheme,
} from '../../src/theme/brandTheme';
import { useResponsiveLayout } from '../../src/theme/responsive';
import { StatusBadge } from '../../src/components/StatusBadge';

const THEME_MODES: Array<{ id: ThemePreferenceMode; label: string }> = [
  { id: 'system', label: 'System' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
];

export default function AndroidGovernanceAccountScreen() {
  const palette = useMobileTheme();
  const layout = useResponsiveLayout();
  const {
    apiClient,
    session,
    organizations,
    activeOrganization,
    rbac,
    hasScope,
    switchOrganization,
    signOut,
    serverBaseUrl,
    updateServerUrl,
    themePreference,
    setThemePreference,
    biometricCapabilities,
    biometricLockEnabled,
    setBiometricLock,
    isOffline,
    pendingSyncCount,
    isSyncing,
    lastSyncMessage,
    syncPendingMutations,
  } = useMobileAuth();

  const canReadAudit = hasScope('audit:read') || hasScope('iam:manage');
  const canManageIam = hasScope('iam:manage');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sessions, setSessions] = useState<UserSessionDto[]>([]);
  const [devices, setDevices] = useState<ManagedDeviceDto[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogDto[]>([]);
  const [iamRoles, setIamRoles] = useState<IamRoleDto[]>([]);
  const [iamMembers, setIamMembers] = useState<IamMemberDto[]>([]);
  const [govSettings, setGovSettings] = useState<PlatformSettingDto[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [serverDraft, setServerDraft] = useState(serverBaseUrl);
  const [updatingServer, setUpdatingServer] = useState(false);

  const [enrollCode, setEnrollCode] = useState('');
  const [enrollingDevice, setEnrollingDevice] = useState(false);

  useEffect(() => {
    setServerDraft(serverBaseUrl);
  }, [serverBaseUrl]);

  const loadAccountGovernance = useCallback(async () => {
    if (!apiClient || isOffline) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const tasks: Promise<unknown>[] = [
        apiClient.auth.listSessions().then(res => setSessions(res.items || [])),
        apiClient.auth.listMyDevices().then(res => setDevices(res.items || [])),
      ];
      if (canReadAudit) {
        tasks.push(
          apiClient.operations.listAuditLogs(20).then(items => setAuditLogs(items))
        );
      }
      if (canManageIam) {
        tasks.push(
          apiClient.operations.listIamRoles().then(items => setIamRoles(items)),
          apiClient.operations.listIamMembers().then(items => setIamMembers(items)),
          apiClient.operations.listGovernanceSettings().then(items => setGovSettings(items))
        );
      }
      await Promise.allSettled(tasks);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiClient, isOffline, canReadAudit, canManageIam]);

  useEffect(() => {
    void loadAccountGovernance();
  }, [loadAccountGovernance]);

  const handleToggleBiometricLock = async (next: boolean) => {
    const res = await setBiometricLock(next);
    if (!res.ok) {
      setStatusMsg(res.error || 'Unable to update biometric lock.');
    } else {
      setStatusMsg(
        next ? 'Biometric App Lock enabled for this Android device.' : 'Biometric App Lock disabled.'
      );
    }
  };

  const handleSaveServerEndpoint = async () => {
    setUpdatingServer(true);
    setStatusMsg(null);
    try {
      const res = await updateServerUrl(serverDraft);
      if (!res.ok) {
        setStatusMsg(res.error || 'Invalid or unreachable SCRIBBLE-IT API URL.');
      } else {
        setStatusMsg(`Updated server endpoint to ${res.normalizedUrl}`);
      }
    } finally {
      setUpdatingServer(false);
    }
  };

  const handleEnrollAndroidDevice = async () => {
    if (!apiClient) return;
    const code = enrollCode.trim();
    if (!code) {
      setStatusMsg('Enter an IAM device enrollment code issued by your administrator.');
      return;
    }
    setEnrollingDevice(true);
    setStatusMsg(null);
    try {
      const fingerprint = `android-${session?.backendSessionId || session?.email || 'device'}`;
      const enrolled = await apiClient.auth.enrollDevice({
        enrollment_code: code,
        hostname: `android-${session?.companyId || 'corp'}`,
        os_platform: 'Android',
        client_type: 'mobile',
        device_platform: 'android',
        app_version: ANDROID_APP_VERSION,
        app_id: ANDROID_APP_ID,
        os_version: String(Platform.Version),
        device_model: 'SCRIBBLE-IT Android Mobile',
        device_fingerprint: fingerprint,
      });
      setEnrollCode('');
      setStatusMsg(`Device enrolled (${enrolled.trust_level}): ${enrolled.hostname}`);
      void loadAccountGovernance();
    } catch (err) {
      setStatusMsg(formatMobileApiError(err, 'Device enrollment failed.'));
    } finally {
      setEnrollingDevice(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    if (!apiClient) return;
    try {
      await apiClient.auth.revokeSession(sessionId);
      setStatusMsg('Session revoked successfully.');
      void loadAccountGovernance();
    } catch (err) {
      setStatusMsg(formatMobileApiError(err, 'Failed to revoke session.'));
    }
  };

  const handleRevokeAllOtherSessions = async () => {
    if (!apiClient) return;
    try {
      const res = await apiClient.auth.revokeAllSessions(true);
      setStatusMsg(`Revoked ${res.revoked_count} other active session(s).`);
      void loadAccountGovernance();
    } catch (err) {
      setStatusMsg(formatMobileApiError(err, 'Failed to revoke other sessions.'));
    }
  };

  const handleOrgSwitch = async (orgId: string) => {
    const res = await switchOrganization(orgId);
    if (!res.ok) {
      setStatusMsg(res.error || 'Failed to switch organization.');
    } else {
      setStatusMsg('Switched active organization.');
      void loadAccountGovernance();
    }
  };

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
            void loadAccountGovernance();
          }}
          tintColor={palette.primary}
        />
      }
    >
      {/* Profile & Clearance Card */}
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            {session?.name || 'Authenticated User'}
          </Text>
          <StatusBadge label={rbac.clearanceLabel} tone="info" />
        </View>
        <Text style={[styles.subtext, { color: palette.textSecondary }]}>{session?.email}</Text>
        <Text style={[styles.subtext, { color: palette.textMuted }]}>
          Portal: {session?.portalType} · Effective Scopes:{' '}
          {(session?.effectivePermissions || []).join(', ') || 'None'}
        </Text>
      </View>

      {statusMsg && (
        <View style={[styles.card, { backgroundColor: palette.surfaceElevated, borderColor: palette.primary }]}>
          <Text style={{ color: palette.textPrimary, fontSize: 12 }}>{statusMsg}</Text>
        </View>
      )}

      {/* App Settings: Theme, Biometrics, Offline Sync & Server URL */}
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
          Security &amp; Preferences
        </Text>

        {/* Biometric App Lock Toggle */}
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>
              Biometric App Lock
            </Text>
            <Text style={[styles.subtext, { color: palette.textMuted }]}>
              {biometricCapabilities.label}
            </Text>
          </View>
          <Switch
            accessibilityLabel="Toggle Biometric App Lock"
            value={biometricLockEnabled}
            disabled={!biometricCapabilities.available}
            onValueChange={val => void handleToggleBiometricLock(val)}
            trackColor={{ false: palette.border, true: palette.primary }}
          />
        </View>

        {/* Appearance Theme */}
        <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>Appearance Theme</Text>
        <View style={styles.chipRow}>
          {THEME_MODES.map(mode => {
            const active = themePreference === mode.id;
            return (
              <Pressable
                key={mode.id}
                onPress={() => void setThemePreference(mode.id)}
                style={[
                  styles.chipBtn,
                  {
                    backgroundColor: active ? palette.primary : palette.background,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? '#FFFFFF' : palette.textSecondary,
                    fontSize: 12,
                    fontWeight: '700',
                  }}
                >
                  {mode.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Offline Queue Control */}
        <View style={[styles.listItem, { borderColor: palette.border, backgroundColor: palette.background }]}>
          <View style={styles.rowBetween}>
            <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>
              Offline Sync Queue ({pendingSyncCount})
            </Text>
            <Pressable
              disabled={isOffline || isSyncing || pendingSyncCount === 0}
              onPress={() => void syncPendingMutations()}
            >
              <Text
                style={{
                  color: isOffline || pendingSyncCount === 0 ? palette.textMuted : palette.primary,
                  fontSize: 12,
                  fontWeight: '700',
                }}
              >
                {isSyncing ? 'Syncing...' : 'Sync Now'}
              </Text>
            </Pressable>
          </View>
          {lastSyncMessage && (
            <Text style={[styles.subtext, { color: palette.textMuted }]}>{lastSyncMessage}</Text>
          )}
        </View>

        {/* Backend Server URL */}
        <Text style={[styles.fieldLabel, { color: palette.textSecondary }]}>Server API URL</Text>
        <View style={styles.inlineRow}>
          <TextInput
            accessibilityLabel="Update Backend Server URL"
            value={serverDraft}
            onChangeText={setServerDraft}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="https://api.scribbleit.njuregroup.in"
            placeholderTextColor={palette.textMuted}
            style={[
              styles.inlineInput,
              { borderColor: palette.border, backgroundColor: palette.background, color: palette.textPrimary },
            ]}
          />
          <Pressable
            disabled={updatingServer || isOffline}
            onPress={() => void handleSaveServerEndpoint()}
            style={[styles.inlineBtn, { backgroundColor: palette.primary, opacity: isOffline ? 0.6 : 1 }]}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
              {updatingServer ? '...' : 'Update'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Multi-Tenant Organization Switcher */}
      {organizations.length > 0 && (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            Organizations ({organizations.length})
          </Text>
          {organizations.map(org => {
            const isCurrent = org.id === activeOrganization?.id;
            return (
              <Pressable
                key={org.id}
                disabled={isCurrent || isOffline}
                onPress={() => void handleOrgSwitch(org.id)}
                style={[
                  styles.listItem,
                  {
                    borderColor: isCurrent ? palette.primary : palette.border,
                    backgroundColor: palette.background,
                  },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>{org.name}</Text>
                  <StatusBadge
                    label={isCurrent ? 'Active' : org.company_code}
                    tone={isCurrent ? 'success' : 'neutral'}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* Active Sessions Inventory */}
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            Active Sessions ({sessions.length})
          </Text>
          {sessions.some(s => !s.is_current) && !isOffline && (
            <Pressable onPress={() => void handleRevokeAllOtherSessions()}>
              <Text style={{ color: palette.danger, fontSize: 12, fontWeight: '700' }}>
                Revoke Others
              </Text>
            </Pressable>
          )}
        </View>
        {loading ? (
          <ActivityIndicator size="small" color={palette.primary} />
        ) : sessions.length === 0 ? (
          <Text style={[styles.subtext, { color: palette.textMuted }]}>No session records available.</Text>
        ) : (
          sessions.slice(0, 6).map(sess => (
            <View
              key={sess.id}
              style={[styles.listItem, { borderColor: palette.border, backgroundColor: palette.background }]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>
                  {sess.device_name || `${sess.client_platform} (${sess.client_type})`}
                </Text>
                {sess.is_current ? (
                  <StatusBadge label="Current" tone="success" />
                ) : (
                  <Pressable onPress={() => void handleRevokeSession(sess.id)}>
                    <Text style={{ color: palette.danger, fontSize: 12, fontWeight: '700' }}>
                      Revoke
                    </Text>
                  </Pressable>
                )}
              </View>
              <Text style={[styles.subtext, { color: palette.textMuted }]}>
                {sess.client_platform} · {sess.ip_address || 'IP private'}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* Managed Devices & Self-Enrollment */}
      <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
        <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
          Enrolled Trust Devices ({devices.length})
        </Text>
        <View style={styles.inlineRow}>
          <TextInput
            accessibilityLabel="IAM Enrollment Code"
            value={enrollCode}
            onChangeText={setEnrollCode}
            autoCapitalize="characters"
            placeholder="Enter IAM enrollment code..."
            placeholderTextColor={palette.textMuted}
            style={[
              styles.inlineInput,
              { borderColor: palette.border, backgroundColor: palette.background, color: palette.textPrimary },
            ]}
          />
          <Pressable
            disabled={enrollingDevice || isOffline}
            onPress={() => void handleEnrollAndroidDevice()}
            style={[styles.inlineBtn, { backgroundColor: palette.primary, opacity: isOffline ? 0.6 : 1 }]}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
              {enrollingDevice ? '...' : 'Enroll'}
            </Text>
          </Pressable>
        </View>
        {devices.length === 0 ? (
          <Text style={[styles.subtext, { color: palette.textMuted }]}>
            No enrolled trusted devices bound to this account.
          </Text>
        ) : (
          devices.slice(0, 5).map(dev => (
            <View
              key={dev.id}
              style={[styles.listItem, { borderColor: palette.border, backgroundColor: palette.background }]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>{dev.hostname}</Text>
                <StatusBadge label={dev.status} tone={dev.status === 'active' ? 'success' : 'warning'} />
              </View>
              <Text style={[styles.subtext, { color: palette.textMuted }]}>
                {dev.os_platform} · {dev.mdm_provider} · {dev.trust_level}
              </Text>
            </View>
          ))
        )}
      </View>

      {/* IAM & Tenant Governance Panel (Gated on iam:manage) */}
      {canManageIam && (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            IAM &amp; Tenant Governance
          </Text>
          <Text style={[styles.subtext, { color: palette.textSecondary }]}>
            Roles: {iamRoles.length} · Members: {iamMembers.length} · Policies: {govSettings.length}
          </Text>
          {iamRoles.slice(0, 4).map(role => (
            <View
              key={role.id}
              style={[styles.listItem, { borderColor: palette.border, backgroundColor: palette.background }]}
            >
              <View style={styles.rowBetween}>
                <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>{role.name}</Text>
                <StatusBadge
                  label={`${role.permissions.length} scopes`}
                  tone={role.mfa_required ? 'warning' : 'neutral'}
                />
              </View>
              <Text style={[styles.subtext, { color: palette.textMuted }]} numberOfLines={2}>
                {role.description || role.permissions.join(', ')}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Audit Logs (Gated on audit:read or iam:manage) */}
      {canReadAudit && (
        <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
            Recent Append-Only Audit Stream
          </Text>
          {auditLogs.length === 0 ? (
            <Text style={[styles.subtext, { color: palette.textMuted }]}>No audit records found.</Text>
          ) : (
            auditLogs.slice(0, 8).map(log => (
              <View
                key={log.id}
                style={[styles.listItem, { borderColor: palette.border, backgroundColor: palette.background }]}
              >
                <Text style={[styles.itemTitle, { color: palette.textPrimary }]}>
                  [{log.module}] {log.action}
                </Text>
                <Text style={[styles.subtext, { color: palette.textMuted }]}>
                  {log.actor_email} · {log.detail}
                </Text>
              </View>
            ))
          )}
        </View>
      )}

      {/* Sign Out + App Identity */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sign Out of SCRIBBLE-IT"
        onPress={() => void signOut()}
        style={[styles.logoutBtn, { borderColor: palette.danger }]}
      >
        <Ionicons name="log-out-outline" size={18} color={palette.danger} />
        <Text style={[styles.logoutText, { color: palette.danger }]}>Sign Out &amp; Revoke Token</Text>
      </Pressable>

      <Text style={[styles.footer, { color: palette.textMuted }]}>
        {SCRIBBLE_IT_BRAND.productName} Android v{ANDROID_APP_VERSION} ({ANDROID_APP_ID})
        {'\n'}
        {SCRIBBLE_IT_BRAND.organizationFull} · {SCRIBBLE_IT_BRAND.developer}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingVertical: 16, gap: 14, paddingBottom: 36 },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginTop: 2 },
  subtext: { fontSize: 12, lineHeight: 17 },
  chipRow: { flexDirection: 'row', gap: 8 },
  chipBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  inlineRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  inlineInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
  inlineBtn: {
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: 'center',
  },
  listItem: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    gap: 4,
  },
  itemTitle: { fontSize: 13, fontWeight: '700', flex: 1 },
  logoutBtn: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { fontSize: 14, fontWeight: '700' },
  footer: { textAlign: 'center', fontSize: 11, lineHeight: 17 },
});
