import React, { useState } from 'react';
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
import type { IncidentCategory, IncidentPriority } from '@scribble-it/types';
import { useMobileAuth } from '../src/context/MobileAuthContext';
import { formatMobileApiError } from '../src/services/mobileApiClient';
import { useMobileTheme } from '../src/theme/brandTheme';
import { useResponsiveLayout } from '../src/theme/responsive';

const PRIORITIES: IncidentPriority[] = ['P1', 'P2', 'P3', 'P4'];
const CATEGORIES: Array<{ id: IncidentCategory; label: string }> = [
  { id: 'network', label: 'Network' },
  { id: 'software', label: 'Software' },
  { id: 'hardware', label: 'Hardware' },
  { id: 'security', label: 'Security' },
  { id: 'access', label: 'Access' },
  { id: 'telephony', label: 'Telephony' },
];

export default function AndroidCreateIncidentScreen() {
  const palette = useMobileTheme();
  const layout = useResponsiveLayout();
  const router = useRouter();
  const { apiClient, isOffline, queueOfflineMutation } = useMobileAuth();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<IncidentPriority>('P3');
  const [category, setCategory] = useState<IncidentCategory>('software');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [queuedMsg, setQueuedMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMsg(null);
    setQueuedMsg(null);
    if (!title.trim()) {
      setErrorMsg('Incident title is required.');
      return;
    }

    if (isOffline || !apiClient) {
      const queued = await queueOfflineMutation({
        kind: 'create_incident',
        payload: {
          title: title.trim(),
          description: description.trim() || title.trim(),
          priority,
          category,
        },
      });
      if (queued) {
        setQueuedMsg('Offline: Incident queued locally and will auto-sync upon reconnect.');
        setTitle('');
        setDescription('');
      } else {
        setErrorMsg('Unable to queue incident offline.');
      }
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiClient.itsm.createIncident({
        title: title.trim(),
        description: description.trim() || title.trim(),
        priority,
        category,
        source_channel: 'portal',
      });
      router.replace(`/record/incident/${created.id}`);
    } catch (err) {
      setErrorMsg(formatMobileApiError(err, 'Failed to create incident.'));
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
        <Text style={[styles.label, { color: palette.textSecondary }]}>Title *</Text>
        <TextInput
          accessibilityLabel="Incident Title"
          value={title}
          onChangeText={setTitle}
          placeholder="Concise summary of the IT issue"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            { borderColor: palette.border, backgroundColor: palette.surface, color: palette.textPrimary },
          ]}
        />

        <Text style={[styles.label, { color: palette.textSecondary }]}>Priority</Text>
        <View style={styles.chipRow}>
          {PRIORITIES.map(p => {
            const active = p === priority;
            return (
              <Pressable
                key={p}
                onPress={() => setPriority(p)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? palette.primary : palette.surface,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? '#FFFFFF' : palette.textSecondary }]}>
                  {p}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: palette.textSecondary }]}>Category</Text>
        <View style={styles.chipRow}>
          {CATEGORIES.map(cat => {
            const active = cat.id === category;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setCategory(cat.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? palette.primary : palette.surface,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? '#FFFFFF' : palette.textSecondary }]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: palette.textSecondary }]}>Description</Text>
        <TextInput
          accessibilityLabel="Incident Description"
          value={description}
          onChangeText={setDescription}
          placeholder="Affected service, symptoms, and user impact..."
          placeholderTextColor={palette.textMuted}
          multiline
          numberOfLines={5}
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
              ? 'Submitting Incident...'
              : isOffline
              ? 'Queue Incident Offline'
              : 'Submit Incident'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { paddingVertical: 16, gap: 12 },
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
    minHeight: 110,
    fontSize: 14,
  },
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
