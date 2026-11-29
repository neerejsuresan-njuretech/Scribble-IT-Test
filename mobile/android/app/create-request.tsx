import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import type { CatalogItemDto } from '@scribble-it/types';
import { useMobileAuth } from '../src/context/MobileAuthContext';
import { formatMobileApiError } from '../src/services/mobileApiClient';
import { useMobileTheme } from '../src/theme/brandTheme';
import { useResponsiveLayout } from '../src/theme/responsive';

export default function AndroidCreateRequestScreen() {
  const palette = useMobileTheme();
  const layout = useResponsiveLayout();
  const router = useRouter();
  const { apiClient, isOffline, session, me, offlineStore, queueOfflineMutation } = useMobileAuth();

  const [catalog, setCatalog] = useState<CatalogItemDto[]>([]);
  const [selectedCatalogId, setSelectedCatalogId] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [department, setDepartment] = useState(session?.department || 'IT Operations');
  const [description, setDescription] = useState('');
  const [deliveryDays, setDeliveryDays] = useState('3');
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [queuedMsg, setQueuedMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const orgId = session?.backendOrganizationId || me?.organization_id;

    const loadCatalog = async () => {
      if (orgId && offlineStore) {
        const cached = await offlineStore.loadOrgCache<CatalogItemDto[]>(orgId, 'request_catalog');
        if (cached && active && cached.data.length > 0) {
          setCatalog(cached.data.filter(item => item.is_active));
        }
      }
      if (!apiClient || isOffline) {
        if (active) setLoadingCatalog(false);
        return;
      }
      try {
        const items = await apiClient.itsm.listRequestCatalog();
        if (active) {
          const activeItems = (items || []).filter(item => item.is_active);
          setCatalog(activeItems);
          if (orgId && offlineStore) {
            await offlineStore.saveOrgCache(orgId, 'request_catalog', activeItems);
          }
        }
      } catch {
        // Allow manual custom request even when catalog fails or offline
      } finally {
        if (active) setLoadingCatalog(false);
      }
    };

    void loadCatalog();
    return () => {
      active = false;
    };
  }, [apiClient, isOffline, session?.backendOrganizationId, me?.organization_id, offlineStore]);

  const handleSelectCatalog = (item: CatalogItemDto) => {
    setSelectedCatalogId(item.id);
    setItemName(item.title);
    if (!description.trim() && item.description) {
      setDescription(item.description);
    }
    const estDays = Math.max(1, Math.ceil((item.estimated_hours || 24) / 24));
    setDeliveryDays(String(estDays));
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setQueuedMsg(null);
    const trimmedTitle = itemName.trim();
    if (!trimmedTitle) {
      setErrorMsg('Select a catalog item or enter a service request title.');
      return;
    }
    const estDays = Math.max(1, Number.parseInt(deliveryDays, 10) || 3);

    if (isOffline || !apiClient) {
      const queued = await queueOfflineMutation({
        kind: 'create_request',
        payload: {
          catalog_item_name: trimmedTitle,
          description: description.trim() || trimmedTitle,
          department: department.trim() || 'IT Operations',
          delivery_estimate_days: estDays,
        },
      });
      if (queued) {
        setQueuedMsg('Offline: Service Request queued and will auto-sync when connected.');
        setItemName('');
        setDescription('');
      } else {
        setErrorMsg('Unable to queue request offline right now.');
      }
      return;
    }

    setSubmitting(true);
    try {
      const selectedItem = catalog.find(c => c.id === selectedCatalogId);
      const created = await apiClient.itsm.createRequest({
        catalog_item_id: selectedItem?.id,
        catalog_item_name: trimmedTitle,
        description: description.trim() || trimmedTitle,
        department: department.trim() || 'IT Operations',
        cost: selectedItem ? Number(selectedItem.price || 0) : 0,
        delivery_estimate_days: estDays,
      });
      router.replace(`/record/request/${created.id}`);
    } catch (err) {
      setErrorMsg(formatMobileApiError(err, 'Failed to submit service request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: palette.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            paddingHorizontal: layout.horizontalPadding,
            maxWidth: layout.contentMaxWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.label, { color: palette.textSecondary }]}>
          Service Catalog Items
        </Text>
        {loadingCatalog ? (
          <ActivityIndicator size="small" color={palette.primary} style={{ alignSelf: 'flex-start' }} />
        ) : catalog.length === 0 ? (
          <Text style={{ color: palette.textMuted, fontSize: 12 }}>
            No published catalog items loaded — submit a custom service request below.
          </Text>
        ) : (
          <View style={styles.chipRow}>
            {catalog.map(item => {
              const active = item.id === selectedCatalogId;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => handleSelectCatalog(item)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? palette.primary : palette.surface,
                      borderColor: active ? palette.primary : palette.border,
                    },
                  ]}
                >
                  <Text style={[styles.chipText, { color: active ? '#FFFFFF' : palette.textPrimary }]}>
                    {item.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <Text style={[styles.label, { color: palette.textSecondary }]}>Requested Item / Service *</Text>
        <TextInput
          accessibilityLabel="Service Request Item Name"
          value={itemName}
          onChangeText={val => {
            setItemName(val);
            setSelectedCatalogId(null);
          }}
          placeholder="e.g., VPN Access Provisioning or MacBook Pro Refresh"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            { borderColor: palette.border, backgroundColor: palette.surface, color: palette.textPrimary },
          ]}
        />

        <View style={styles.rowInputs}>
          <View style={styles.flex}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>Department</Text>
            <TextInput
              accessibilityLabel="Requesting Department"
              value={department}
              onChangeText={setDepartment}
              placeholder="IT Operations"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                { borderColor: palette.border, backgroundColor: palette.surface, color: palette.textPrimary },
              ]}
            />
          </View>
          <View style={{ width: 120 }}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>Target Days</Text>
            <TextInput
              accessibilityLabel="Delivery Estimate Days"
              value={deliveryDays}
              onChangeText={setDeliveryDays}
              keyboardType="number-pad"
              maxLength={3}
              style={[
                styles.input,
                { borderColor: palette.border, backgroundColor: palette.surface, color: palette.textPrimary },
              ]}
            />
          </View>
        </View>

        <Text style={[styles.label, { color: palette.textSecondary }]}>Business Justification</Text>
        <TextInput
          accessibilityLabel="Service Request Justification"
          value={description}
          onChangeText={setDescription}
          placeholder="Specify access scope, manager approval context, or hardware details..."
          placeholderTextColor={palette.textMuted}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          style={[
            styles.textarea,
            { borderColor: palette.border, backgroundColor: palette.surface, color: palette.textPrimary },
          ]}
        />

        {errorMsg && <Text style={{ color: palette.danger, fontSize: 13 }}>{errorMsg}</Text>}
        {queuedMsg && <Text style={{ color: palette.success, fontSize: 13 }}>{queuedMsg}</Text>}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Submit Service Request"
          disabled={submitting}
          onPress={() => void handleSubmit()}
          style={[
            styles.submitBtn,
            { backgroundColor: palette.primary, opacity: submitting ? 0.65 : 1 },
          ]}
        >
          {submitting && <ActivityIndicator size="small" color="#FFFFFF" />}
          <Text style={styles.submitText}>
            {submitting
              ? 'Submitting Request...'
              : isOffline
              ? 'Queue Request Offline'
              : 'Submit Service Request'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { paddingVertical: 16, gap: 12, paddingBottom: 32 },
  label: { fontSize: 12, fontWeight: '700', marginTop: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  textarea: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 11,
    minHeight: 100,
    fontSize: 14,
  },
  rowInputs: { flexDirection: 'row', gap: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipText: { fontSize: 12, fontWeight: '700' },
  submitBtn: {
    marginTop: 8,
    borderRadius: 8,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
