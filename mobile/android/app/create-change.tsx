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
import type { ChangeRequest } from '@scribble-it/types';
import { useMobileAuth } from '../src/context/MobileAuthContext';
import { formatMobileApiError } from '../src/services/mobileApiClient';
import { useMobileTheme } from '../src/theme/brandTheme';
import { useResponsiveLayout } from '../src/theme/responsive';

const CHANGE_TYPES: Array<{ id: ChangeRequest['type']; label: string }> = [
  { id: 'standard', label: 'Standard' },
  { id: 'normal', label: 'Normal (CAB)' },
  { id: 'emergency', label: 'Emergency' },
];

const RISK_LEVELS: Array<{ id: ChangeRequest['riskScore']; label: string }> = [
  { id: 'low', label: 'Low Risk' },
  { id: 'medium', label: 'Medium Risk' },
  { id: 'high', label: 'High Risk' },
];

export default function AndroidCreateChangeScreen() {
  const palette = useMobileTheme();
  const layout = useResponsiveLayout();
  const router = useRouter();
  const { apiClient, isOffline, hasScope } = useMobileAuth();

  const [title, setTitle] = useState('');
  const [changeType, setChangeType] = useState<ChangeRequest['type']>('normal');
  const [riskScore, setRiskScore] = useState<ChangeRequest['riskScore']>('medium');
  const [reason, setReason] = useState('');
  const [implementationPlan, setImplementationPlan] = useState('');
  const [rollbackPlan, setRollbackPlan] = useState('');
  const [testPlan, setTestPlan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canWriteChanges = hasScope('incidents:write');

  const handleSubmit = async () => {
    setErrorMsg(null);
    if (!canWriteChanges) {
      setErrorMsg('Your current role lacks permission (incidents:write) to file RFC changes.');
      return;
    }
    if (!apiClient || isOffline) {
      setErrorMsg('Creating RFC Change Requests requires an active server connection.');
      return;
    }
    if (!title.trim() || !reason.trim()) {
      setErrorMsg('Change title and business reason are required.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiClient.itsm.createChange({
        title: title.trim(),
        change_type: changeType,
        risk_score: riskScore,
        reason: reason.trim(),
        implementation_plan: implementationPlan.trim() || 'Follow standard change window runbook.',
        rollback_plan: rollbackPlan.trim() || 'Revert configuration snapshot and verify health.',
        test_plan: testPlan.trim() || 'Verify service endpoints and smoke checks post-deploy.',
      });
      router.replace(`/record/change/${created.id}`);
    } catch (err) {
      setErrorMsg(formatMobileApiError(err, 'Failed to create Change Request.'));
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
        {!canWriteChanges && (
          <View style={[styles.warnBox, { borderColor: palette.warning, backgroundColor: palette.surface }]}>
            <Text style={{ color: palette.warning, fontSize: 12, fontWeight: '700' }}>
              Read-only permission: Your account requires incidents:write scope to submit changes.
            </Text>
          </View>
        )}

        <Text style={[styles.label, { color: palette.textSecondary }]}>Change Summary / RFC Title *</Text>
        <TextInput
          accessibilityLabel="Change Title"
          value={title}
          onChangeText={setTitle}
          placeholder="e.g., Upgrade Core Firewall HA Firmware v11.4"
          placeholderTextColor={palette.textMuted}
          style={[
            styles.input,
            { borderColor: palette.border, backgroundColor: palette.surface, color: palette.textPrimary },
          ]}
        />

        <Text style={[styles.label, { color: palette.textSecondary }]}>Change Classification</Text>
        <View style={styles.chipRow}>
          {CHANGE_TYPES.map(t => {
            const active = t.id === changeType;
            return (
              <Pressable
                key={t.id}
                onPress={() => setChangeType(t.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? palette.primary : palette.surface,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? '#FFFFFF' : palette.textSecondary }]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: palette.textSecondary }]}>Assessed Risk Level</Text>
        <View style={styles.chipRow}>
          {RISK_LEVELS.map(r => {
            const active = r.id === riskScore;
            return (
              <Pressable
                key={r.id}
                onPress={() => setRiskScore(r.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? palette.primary : palette.surface,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? '#FFFFFF' : palette.textSecondary }]}>
                  {r.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.label, { color: palette.textSecondary }]}>Reason &amp; Scope *</Text>
        <TextInput
          accessibilityLabel="Change Reason"
          value={reason}
          onChangeText={setReason}
          placeholder="Why this change is required and impacted systems..."
          placeholderTextColor={palette.textMuted}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          style={[
            styles.textarea,
            { borderColor: palette.border, backgroundColor: palette.surface, color: palette.textPrimary },
          ]}
        />

        <Text style={[styles.label, { color: palette.textSecondary }]}>Implementation Plan</Text>
        <TextInput
          accessibilityLabel="Implementation Plan"
          value={implementationPlan}
          onChangeText={setImplementationPlan}
          placeholder="Step-by-step execution sequence..."
          placeholderTextColor={palette.textMuted}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          style={[
            styles.textarea,
            { borderColor: palette.border, backgroundColor: palette.surface, color: palette.textPrimary },
          ]}
        />

        <Text style={[styles.label, { color: palette.textSecondary }]}>Rollback Plan</Text>
        <TextInput
          accessibilityLabel="Rollback Plan"
          value={rollbackPlan}
          onChangeText={setRollbackPlan}
          placeholder="Recovery procedure if validation fails..."
          placeholderTextColor={palette.textMuted}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
          style={[
            styles.textarea,
            { borderColor: palette.border, backgroundColor: palette.surface, color: palette.textPrimary },
          ]}
        />

        <Text style={[styles.label, { color: palette.textSecondary }]}>Verification / Test Plan</Text>
        <TextInput
          accessibilityLabel="Test Plan"
          value={testPlan}
          onChangeText={setTestPlan}
          placeholder="Post-change smoke checks..."
          placeholderTextColor={palette.textMuted}
          multiline
          numberOfLines={2}
          textAlignVertical="top"
          style={[
            styles.textarea,
            { minHeight: 74, borderColor: palette.border, backgroundColor: palette.surface, color: palette.textPrimary },
          ]}
        />

        {errorMsg && <Text style={{ color: palette.danger, fontSize: 13 }}>{errorMsg}</Text>}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Submit Change Request"
          disabled={submitting || isOffline || !canWriteChanges}
          onPress={() => void handleSubmit()}
          style={[
            styles.submitBtn,
            {
              backgroundColor: palette.primary,
              opacity: submitting || isOffline || !canWriteChanges ? 0.65 : 1,
            },
          ]}
        >
          {submitting && <ActivityIndicator size="small" color="#FFFFFF" />}
          <Text style={styles.submitText}>
            {submitting ? 'Filing Change RFC...' : 'Create Change Request'}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { paddingVertical: 16, gap: 10, paddingBottom: 36 },
  warnBox: { borderWidth: 1, borderRadius: 8, padding: 10 },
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
    paddingVertical: 10,
    minHeight: 84,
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
