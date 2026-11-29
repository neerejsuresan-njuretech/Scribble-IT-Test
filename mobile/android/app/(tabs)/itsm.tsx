import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type {
  ChangeRequestDto,
  IncidentDto,
  ProblemDto,
  ServiceRequestDto,
} from '@scribble-it/types';
import { useMobileAuth } from '../../src/context/MobileAuthContext';
import { formatMobileApiError } from '../../src/services/mobileApiClient';
import { useMobileTheme } from '../../src/theme/brandTheme';
import { useResponsiveLayout } from '../../src/theme/responsive';
import { StatusBadge } from '../../src/components/StatusBadge';

type ItsmSegment = 'incidents' | 'requests' | 'problems' | 'changes';

interface ItsmRowItem {
  id: string;
  kind: 'incident' | 'request' | 'problem' | 'change';
  title: string;
  subtitle: string;
  status: string;
  badgeTone: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
}

export default function AndroidItsmScreen() {
  const palette = useMobileTheme();
  const layout = useResponsiveLayout();
  const router = useRouter();
  const {
    apiClient,
    session,
    me,
    isModuleEnabled,
    hasScope,
    isOffline,
    offlineStore,
  } = useMobileAuth();

  const availableSegments: Array<{ id: ItsmSegment; label: string }> = [
    { id: 'incidents', label: 'Incidents' },
    { id: 'requests', label: 'Requests' },
    ...(session?.portalType !== 'end_user' && isModuleEnabled('problems')
      ? [{ id: 'problems' as const, label: 'Problems' }]
      : []),
    ...(session?.portalType !== 'end_user' && isModuleEnabled('changes')
      ? [{ id: 'changes' as const, label: 'Changes' }]
      : []),
  ];

  const [segment, setSegment] = useState<ItsmSegment>('incidents');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [items, setItems] = useState<ItsmRowItem[]>([]);
  const [cachedLabel, setCachedLabel] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    const orgId = session?.backendOrganizationId || me?.organization_id;
    const query = search.trim() || undefined;
    const cacheScope = `itsm_${segment}`;
    setErrorMsg(null);
    setCachedLabel(null);

    if (orgId && offlineStore && !query) {
      const cached = await offlineStore.loadOrgCache<ItsmRowItem[]>(orgId, cacheScope);
      if (cached) {
        setItems(cached.data);
        setCachedLabel(cached.savedAt);
      }
    }

    if (!apiClient || isOffline) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      let mapped: ItsmRowItem[] = [];
      if (segment === 'incidents') {
        const res = await apiClient.itsm.listIncidents({ search: query, page_size: 40 });
        mapped = res.items.map((inc: IncidentDto) => ({
          id: inc.id,
          kind: 'incident',
          title: inc.title,
          subtitle: `${inc.priority} · ${inc.category} · ${inc.assignee_name || 'Unassigned'}`,
          status: inc.status,
          badgeTone:
            inc.priority === 'P1'
              ? 'danger'
              : inc.status === 'resolved' || inc.status === 'closed'
              ? 'success'
              : 'info',
        }));
      } else if (segment === 'requests') {
        const res = await apiClient.itsm.listRequests({ search: query, page_size: 40 });
        mapped = res.items.map((req: ServiceRequestDto) => ({
          id: req.id,
          kind: 'request',
          title: req.catalog_item_name,
          subtitle: `${req.requester_name} · ${req.department || 'General'} · Stage ${req.current_stage}`,
          status: req.status,
          badgeTone:
            req.status === 'completed'
              ? 'success'
              : req.status === 'rejected'
              ? 'danger'
              : 'warning',
        }));
      } else if (segment === 'problems') {
        const res = await apiClient.itsm.listProblems({ search: query, page_size: 40 });
        mapped = res.items.map((prb: ProblemDto) => ({
          id: prb.id,
          kind: 'problem',
          title: prb.title,
          subtitle: `${prb.severity} · ${prb.is_known_error ? 'Known Error' : 'Root Cause Open'}`,
          status: prb.status,
          badgeTone: prb.is_known_error ? 'warning' : 'info',
        }));
      } else {
        const res = await apiClient.itsm.listChanges({ search: query, page_size: 40 });
        mapped = res.items.map((chg: ChangeRequestDto) => ({
          id: chg.id,
          kind: 'change',
          title: chg.title,
          subtitle: `${chg.change_type} · Risk: ${chg.risk_score} · Owner: ${chg.assigned_engineer_name}`,
          status: chg.status,
          badgeTone:
            chg.status === 'completed' || chg.status === 'scheduled'
              ? 'success'
              : chg.status === 'cancelled'
              ? 'danger'
              : 'info',
        }));
      }

      setItems(mapped);
      setCachedLabel(null);
      if (orgId && offlineStore && !query) {
        await offlineStore.saveOrgCache(orgId, cacheScope, mapped);
      }
    } catch (err) {
      setErrorMsg(formatMobileApiError(err, 'Unable to load ITSM records.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiClient, isOffline, offlineStore, search, segment, session?.backendOrganizationId, me?.organization_id]);

  useEffect(() => {
    setLoading(true);
    void loadQueue();
  }, [loadQueue]);

  const handleCreateAction = () => {
    if (segment === 'requests') {
      router.push('/create-request');
    } else if (segment === 'changes') {
      router.push('/create-change');
    } else {
      router.push('/create-incident');
    }
  };

  const canShowCreateButton =
    segment === 'incidents' ||
    segment === 'requests' ||
    (segment === 'changes' && hasScope('incidents:write'));

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.innerContainer,
          { maxWidth: layout.contentMaxWidth, width: '100%', alignSelf: 'center' },
        ]}
      >
        {/* Segment Picker + Create CTA */}
        <View
          style={[
            styles.headerControls,
            { borderBottomColor: palette.border, paddingHorizontal: layout.horizontalPadding },
          ]}
        >
          <View style={styles.segmentRow}>
            {availableSegments.map(seg => {
              const active = seg.id === segment;
              return (
                <Pressable
                  key={seg.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSegment(seg.id)}
                  style={[
                    styles.segmentBtn,
                    {
                      backgroundColor: active ? palette.primary : palette.surface,
                      borderColor: active ? palette.primary : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentLabel,
                      { color: active ? '#FFFFFF' : palette.textSecondary },
                    ]}
                  >
                    {seg.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.searchRow}>
            <TextInput
              accessibilityLabel="Filter ITSM records"
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={() => {
                setLoading(true);
                void loadQueue();
              }}
              placeholder={`Search ${segment}...`}
              placeholderTextColor={palette.textMuted}
              returnKeyType="search"
              style={[
                styles.searchInput,
                {
                  borderColor: palette.border,
                  backgroundColor: palette.surface,
                  color: palette.textPrimary,
                },
              ]}
            />
            {canShowCreateButton && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  segment === 'requests'
                    ? 'Create Service Request'
                    : segment === 'changes'
                    ? 'Create Change Request'
                    : 'Create New Incident'
                }
                onPress={handleCreateAction}
                style={[styles.createFabBtn, { backgroundColor: palette.primary }]}
              >
                <Ionicons name="add" size={20} color="#FFFFFF" />
              </Pressable>
            )}
          </View>
        </View>

        {cachedLabel && isOffline && (
          <View style={styles.infoStrip}>
            <Text style={{ color: palette.warning, fontSize: 12 }}>
              Offline cache snapshot ({new Date(cachedLabel).toLocaleTimeString()})
            </Text>
          </View>
        )}

        {errorMsg && (
          <View style={styles.infoStrip}>
            <Text style={{ color: palette.danger, fontSize: 13 }}>{errorMsg}</Text>
          </View>
        )}

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={palette.primary} />
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item: ItsmRowItem) => item.id}
            contentContainerStyle={[styles.listContent, { paddingHorizontal: layout.horizontalPadding }]}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  void loadQueue();
                }}
                tintColor={palette.primary}
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Text style={{ color: palette.textMuted, fontSize: 13 }}>
                  No {segment} match the active organization and filter.
                </Text>
              </View>
            }
            renderItem={({ item }: { item: ItsmRowItem }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push(`/record/${item.kind}/${item.id}`)}
                style={[
                  styles.rowCard,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={styles.rowHeader}>
                  <Text style={[styles.rowTitle, { color: palette.textPrimary }]} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <StatusBadge label={item.status} tone={item.badgeTone} />
                </View>
                <Text style={[styles.rowSubtitle, { color: palette.textMuted }]} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              </Pressable>
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  innerContainer: { flex: 1 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerControls: {
    paddingVertical: 14,
    gap: 10,
    borderBottomWidth: 1,
  },
  segmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  segmentBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  segmentLabel: { fontSize: 12, fontWeight: '700' },
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  createFabBtn: {
    width: 42,
    height: 42,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoStrip: { paddingHorizontal: 16, paddingTop: 10 },
  listContent: { paddingVertical: 14, gap: 10 },
  emptyWrap: { padding: 28, alignItems: 'center' },
  rowCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 14,
    gap: 6,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  rowTitle: { flex: 1, fontSize: 14, fontWeight: '700' },
  rowSubtitle: { fontSize: 12 },
});
