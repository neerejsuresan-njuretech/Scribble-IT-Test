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
  AssetDto,
  CmdbRelationDto,
  GlobalSearchHitDto,
  InventoryItemDto,
  SoftwareLicenseDto,
} from '@scribble-it/types';
import { useMobileAuth } from '../../src/context/MobileAuthContext';
import { formatMobileApiError } from '../../src/services/mobileApiClient';
import { useMobileTheme } from '../../src/theme/brandTheme';
import { useResponsiveLayout } from '../../src/theme/responsive';
import { StatusBadge } from '../../src/components/StatusBadge';

type CmdbTabMode = 'assets' | 'relations' | 'inventory' | 'licenses';

const CMDB_TABS: Array<{ id: CmdbTabMode; label: string }> = [
  { id: 'assets', label: 'Assets' },
  { id: 'relations', label: 'Relations' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'licenses', label: 'Licenses' },
];

export default function AndroidCmdbScreen() {
  const palette = useMobileTheme();
  const layout = useResponsiveLayout();
  const router = useRouter();
  const { apiClient, session, me, isOffline, offlineStore } = useMobileAuth();

  const [tabMode, setTabMode] = useState<CmdbTabMode>('assets');
  const [query, setQuery] = useState('');
  const [assets, setAssets] = useState<AssetDto[]>([]);
  const [expandedAssetId, setExpandedAssetId] = useState<string | null>(null);
  const [relations, setRelations] = useState<CmdbRelationDto[]>([]);
  const [inventory, setInventory] = useState<InventoryItemDto[]>([]);
  const [licenses, setLicenses] = useState<SoftwareLicenseDto[]>([]);
  const [searchHits, setSearchHits] = useState<GlobalSearchHitDto[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadTabData = useCallback(async () => {
    const orgId = session?.backendOrganizationId || me?.organization_id;
    setErrorMsg(null);
    setSearchHits(null);

    if (tabMode === 'assets' && orgId && offlineStore) {
      const cached = await offlineStore.loadOrgCache<AssetDto[]>(orgId, 'cmdb_assets');
      if (cached) {
        setAssets(cached.data);
      }
    }

    if (!apiClient || isOffline) {
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      if (tabMode === 'assets') {
        const res = await apiClient.cmdb.listAssets({ page_size: 40 });
        setAssets(res.items);
        if (orgId && offlineStore) {
          await offlineStore.saveOrgCache(orgId, 'cmdb_assets', res.items);
        }
      } else if (tabMode === 'relations') {
        const rels = await apiClient.cmdb.listCmdbRelations();
        setRelations(rels);
      } else if (tabMode === 'inventory') {
        const inv = await apiClient.cmdb.listInventory();
        setInventory(inv);
      } else {
        const lics = await apiClient.cmdb.listSoftwareLicenses();
        setLicenses(lics);
      }
    } catch (err) {
      setErrorMsg(formatMobileApiError(err, `Unable to load CMDB ${tabMode}.`));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [apiClient, isOffline, offlineStore, session?.backendOrganizationId, me?.organization_id, tabMode]);

  useEffect(() => {
    setLoading(true);
    void loadTabData();
  }, [loadTabData]);

  const runGlobalSearch = async () => {
    if (!apiClient) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setLoading(true);
      void loadTabData();
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiClient.itsm.globalSearch(trimmed, 25);
      setSearchHits(res.hits || []);
    } catch (err) {
      setErrorMsg(formatMobileApiError(err, 'Search failed.'));
    } finally {
      setLoading(false);
    }
  };

  const navigateSearchHit = (hit: GlobalSearchHitDto) => {
    const path = (hit.path || '').toLowerCase();
    if (hit.group === 'Incidents' || path.includes('incident')) {
      router.push(`/record/incident/${hit.id}`);
    } else if (hit.group === 'Tickets & Requests' || path.includes('request')) {
      router.push(`/record/request/${hit.id}`);
    } else if (hit.group === 'Problems & Changes') {
      const kind =
        path.includes('problem') || hit.ref.toUpperCase().startsWith('PRB') ? 'problem' : 'change';
      router.push(`/record/${kind}/${hit.id}`);
    }
  };

  const renderRefresh = (
    <RefreshControl
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void loadTabData();
      }}
      tintColor={palette.primary}
    />
  );

  return (
    <View style={[styles.flex, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.innerContainer,
          { maxWidth: layout.contentMaxWidth, width: '100%', alignSelf: 'center' },
        ]}
      >
        <View
          style={[
            styles.headerPanel,
            { borderBottomColor: palette.border, paddingHorizontal: layout.horizontalPadding },
          ]}
        >
          <View style={styles.tabRow}>
            {CMDB_TABS.map(t => {
              const active = t.id === tabMode && searchHits === null;
              return (
                <Pressable
                  key={t.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    setSearchHits(null);
                    setTabMode(t.id);
                  }}
                  style={[
                    styles.tabBtn,
                    {
                      backgroundColor: active ? palette.primary : palette.surface,
                      borderColor: active ? palette.primary : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.tabLabel,
                      { color: active ? '#FFFFFF' : palette.textSecondary },
                    ]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.searchHeader}>
            <TextInput
              accessibilityLabel="Global Search or CMDB Filter"
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={() => void runGlobalSearch()}
              placeholder="Search Incidents, Changes, Requests & Assets..."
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Execute Search"
              onPress={() => void runGlobalSearch()}
              style={[styles.searchBtn, { backgroundColor: palette.primary }]}
            >
              <Ionicons name="search" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {errorMsg && (
          <View style={styles.errorWrap}>
            <Text style={{ color: palette.danger, fontSize: 13 }}>{errorMsg}</Text>
          </View>
        )}

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={palette.primary} />
          </View>
        ) : searchHits !== null ? (
          <FlatList
            data={searchHits}
            keyExtractor={(item: GlobalSearchHitDto) => `${item.group}-${item.id}`}
            contentContainerStyle={[styles.listContent, { paddingHorizontal: layout.horizontalPadding }]}
            ListHeaderComponent={
              <View style={styles.rowBetween}>
                <Text style={[styles.sectionNote, { color: palette.textMuted }]}>
                  Global Search Results ({searchHits.length})
                </Text>
                <Pressable
                  onPress={() => {
                    setQuery('');
                    setSearchHits(null);
                  }}
                >
                  <Text style={{ color: palette.primary, fontSize: 12, fontWeight: '700' }}>
                    Clear Search
                  </Text>
                </Pressable>
              </View>
            }
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                No matching records found.
              </Text>
            }
            renderItem={({ item }: { item: GlobalSearchHitDto }) => (
              <Pressable
                onPress={() => navigateSearchHit(item)}
                style={[
                  styles.card,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.title, { color: palette.textPrimary }]} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <StatusBadge label={item.group} tone="info" />
                </View>
                {item.subtitle && (
                  <Text style={[styles.subtext, { color: palette.textMuted }]} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                )}
              </Pressable>
            )}
          />
        ) : tabMode === 'assets' ? (
          <FlatList
            data={assets}
            keyExtractor={(item: AssetDto) => item.id}
            contentContainerStyle={[styles.listContent, { paddingHorizontal: layout.horizontalPadding }]}
            refreshControl={renderRefresh}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                No CMDB assets registered in the active organization.
              </Text>
            }
            renderItem={({ item }: { item: AssetDto }) => {
              const expanded = expandedAssetId === item.id;
              return (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setExpandedAssetId(expanded ? null : item.id)}
                  style={[
                    styles.card,
                    { backgroundColor: palette.surface, borderColor: expanded ? palette.primary : palette.border },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.title, { color: palette.textPrimary }]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <StatusBadge
                      label={item.status}
                      tone={item.status === 'in_use' ? 'success' : 'neutral'}
                    />
                  </View>
                  <Text style={[styles.subtext, { color: palette.textMuted }]}>
                    {item.asset_tag} · {item.asset_type} · {item.location || 'Unassigned location'}
                  </Text>
                  {item.assigned_to_name && (
                    <Text style={[styles.subtext, { color: palette.textSecondary }]}>
                      Custodian: {item.assigned_to_name}
                    </Text>
                  )}
                  {expanded && (
                    <View style={[styles.detailBox, { borderTopColor: palette.border }]}>
                      <Text style={[styles.detailText, { color: palette.textSecondary }]}>
                        Model: {item.manufacturer} {item.model} · Serial: {item.serial_number}
                      </Text>
                      <Text style={[styles.detailText, { color: palette.textMuted }]}>
                        IP: {item.ip_address || 'N/A'} · MAC: {item.mac_address || 'N/A'} · Source: {item.sync_source}
                      </Text>
                      <Text style={[styles.detailText, { color: palette.textMuted }]}>
                        Warranty: {item.warranty_expiry || 'Not recorded'} · Book Value: {String(item.current_book_value)}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            }}
          />
        ) : tabMode === 'relations' ? (
          <FlatList
            data={relations}
            keyExtractor={(item: CmdbRelationDto) => item.id}
            contentContainerStyle={[styles.listContent, { paddingHorizontal: layout.horizontalPadding }]}
            refreshControl={renderRefresh}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                No CMDB dependency relationships defined yet.
              </Text>
            }
            renderItem={({ item }: { item: CmdbRelationDto }) => (
              <View
                style={[
                  styles.card,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.title, { color: palette.textPrimary }]}>
                    {item.relation_type.replace('_', ' ')}
                  </Text>
                  <StatusBadge
                    label={item.criticality}
                    tone={item.criticality === 'critical' ? 'danger' : 'info'}
                  />
                </View>
                <Text style={[styles.subtext, { color: palette.textMuted }]}>
                  Source CI: {item.source_asset_id} {'->'} Target CI: {item.target_asset_id}
                </Text>
              </View>
            )}
          />
        ) : tabMode === 'inventory' ? (
          <FlatList
            data={inventory}
            keyExtractor={(item: InventoryItemDto) => item.id}
            contentContainerStyle={[styles.listContent, { paddingHorizontal: layout.horizontalPadding }]}
            refreshControl={renderRefresh}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                No inventory consumables or stock items recorded.
              </Text>
            }
            renderItem={({ item }: { item: InventoryItemDto }) => (
              <View
                style={[
                  styles.card,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.title, { color: palette.textPrimary }]}>{item.name}</Text>
                  <StatusBadge
                    label={`Qty: ${item.quantity}`}
                    tone={item.quantity <= item.min_threshold ? 'danger' : 'success'}
                  />
                </View>
                <Text style={[styles.subtext, { color: palette.textMuted }]}>
                  SKU: {item.sku} · {item.category} · Min: {item.min_threshold} · {item.location}
                </Text>
              </View>
            )}
          />
        ) : (
          <FlatList
            data={licenses}
            keyExtractor={(item: SoftwareLicenseDto) => item.id}
            contentContainerStyle={[styles.listContent, { paddingHorizontal: layout.horizontalPadding }]}
            refreshControl={renderRefresh}
            ListEmptyComponent={
              <Text style={[styles.emptyText, { color: palette.textMuted }]}>
                No software licenses registered for this tenant.
              </Text>
            }
            renderItem={({ item }: { item: SoftwareLicenseDto }) => (
              <View
                style={[
                  styles.card,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.title, { color: palette.textPrimary }]}>
                    {item.name} ({item.version})
                  </Text>
                  <StatusBadge
                    label={item.compliance_status}
                    tone={
                      item.compliance_status === 'compliant'
                        ? 'success'
                        : item.compliance_status === 'over_allocated'
                        ? 'danger'
                        : 'warning'
                    }
                  />
                </View>
                <Text style={[styles.subtext, { color: palette.textMuted }]}>
                  {item.vendor} · Seats: {item.used_seats}/{item.total_seats} · {item.license_type}
                </Text>
              </View>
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
  headerPanel: {
    paddingVertical: 12,
    gap: 10,
    borderBottomWidth: 1,
  },
  tabRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tabBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  tabLabel: { fontSize: 12, fontWeight: '700' },
  searchHeader: {
    flexDirection: 'row',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  searchBtn: {
    width: 42,
    height: 42,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorWrap: { padding: 14 },
  listContent: { paddingVertical: 14, gap: 10 },
  sectionNote: { fontSize: 12, fontWeight: '600' },
  emptyText: { textAlign: 'center', padding: 24, fontSize: 13 },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  card: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 13,
    gap: 5,
  },
  title: { fontSize: 14, fontWeight: '700', flex: 1 },
  subtext: { fontSize: 12 },
  detailBox: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 4,
  },
  detailText: { fontSize: 11 },
});
