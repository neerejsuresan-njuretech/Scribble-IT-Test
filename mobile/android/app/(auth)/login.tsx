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
import { Ionicons } from '@expo/vector-icons';
import type { AuthPortalType } from '@scribble-it/types';
import { useMobileAuth } from '../../src/context/MobileAuthContext';
import { testServerConnection } from '../../src/services/mobileApiClient';
import { SCRIBBLE_IT_BRAND, useMobileTheme } from '../../src/theme/brandTheme';
import { useResponsiveLayout } from '../../src/theme/responsive';

const PORTAL_OPTIONS: Array<{ id: AuthPortalType; label: string }> = [
  { id: 'employee', label: 'Employee Ops' },
  { id: 'super_admin', label: 'Super Admin' },
  { id: 'iam', label: 'IAM Officer' },
  { id: 'end_user', label: 'End User' },
];

export default function AndroidLoginScreen() {
  const palette = useMobileTheme();
  const layout = useResponsiveLayout();
  const { serverBaseUrl, updateServerUrl, signIn, isOffline } = useMobileAuth();

  const [serverInput, setServerInput] = useState(serverBaseUrl || '');
  const [serverVerified, setServerVerified] = useState(Boolean(serverBaseUrl));
  const [testingServer, setTestingServer] = useState(false);
  const [serverFeedback, setServerFeedback] = useState<string | null>(null);

  const [portalType, setPortalType] = useState<AuthPortalType>('employee');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hidePassword, setHidePassword] = useState(true);
  const [orgSlug, setOrgSlug] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (serverBaseUrl && !serverInput) {
      setServerInput(serverBaseUrl);
      setServerVerified(true);
    }
  }, [serverBaseUrl, serverInput]);

  const handleTestAndSaveServer = async () => {
    setErrorMsg(null);
    setServerFeedback(null);
    setTestingServer(true);
    try {
      const check = await testServerConnection(serverInput);
      if (!check.ok) {
        setServerVerified(false);
        setServerFeedback(check.error || 'Unable to verify server.');
        return;
      }
      const saved = await updateServerUrl(check.normalizedUrl);
      if (!saved.ok) {
        setServerVerified(false);
        setServerFeedback(saved.error || 'Unable to persist server URL.');
        return;
      }
      setServerInput(saved.normalizedUrl || check.normalizedUrl);
      setServerVerified(true);
      setServerFeedback(
        `Connected (${check.config?.instance_name || 'SCRIBBLE-IT API'}) · v${check.config?.api_version || '1'}`
      );
    } finally {
      setTestingServer(false);
    }
  };

  const handleLogin = async () => {
    setErrorMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Enter both corporate email and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (!serverVerified && serverInput.trim()) {
        const saved = await updateServerUrl(serverInput);
        if (!saved.ok) {
          setErrorMsg(saved.error || 'Server connection failed.');
          return;
        }
        setServerVerified(true);
      }

      const res = await signIn({
        portalType,
        email,
        password,
        organizationSlug: orgSlug || undefined,
        mfaCode: mfaCode || undefined,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Authentication failed.');
      }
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
          styles.scrollContent,
          {
            paddingHorizontal: layout.horizontalPadding,
            maxWidth: layout.contentMaxWidth,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header Brand Card */}
        <View style={[styles.brandBanner, { backgroundColor: palette.navy }]}>
          <Text style={styles.brandName}>{SCRIBBLE_IT_BRAND.productName}</Text>
          <Text style={styles.brandTagline}>{SCRIBBLE_IT_BRAND.tagline}</Text>
          <Text style={styles.brandOrg}>{SCRIBBLE_IT_BRAND.organizationFull}</Text>
        </View>

        {/* Backend Server Configuration */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
            1. FastAPI Backend Endpoint
          </Text>
          <Text style={[styles.helperText, { color: palette.textMuted }]}>
            Use HTTPS for production servers or http://10.0.2.2:8000 for local Android emulator testing.
          </Text>

          <TextInput
            accessibilityLabel="Backend Server URL"
            value={serverInput}
            onChangeText={val => {
              setServerInput(val);
              setServerVerified(false);
            }}
            placeholder="https://api.scribbleit.njuregroup.in"
            placeholderTextColor={palette.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            style={[
              styles.input,
              {
                borderColor: palette.border,
                backgroundColor: palette.background,
                color: palette.textPrimary,
              },
            ]}
          />

          <View style={styles.serverPresetRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setServerInput('http://10.0.2.2:8000');
                setServerVerified(false);
              }}
              style={[styles.presetChip, { borderColor: palette.border, backgroundColor: palette.background }]}
            >
              <Text style={{ color: palette.textSecondary, fontSize: 11, fontWeight: '600' }}>
                Emulator Loopback (10.0.2.2:8000)
              </Text>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Verify and Save Backend Server"
            disabled={testingServer || isOffline}
            onPress={handleTestAndSaveServer}
            style={({ pressed }) => [
              styles.secondaryBtn,
              {
                borderColor: palette.primary,
                backgroundColor: pressed ? palette.surfaceElevated : palette.background,
                opacity: testingServer || isOffline ? 0.6 : 1,
              },
            ]}
          >
            {testingServer ? (
              <ActivityIndicator size="small" color={palette.primary} />
            ) : (
              <Ionicons name="pulse-outline" size={16} color={palette.primary} />
            )}
            <Text style={[styles.secondaryBtnText, { color: palette.primary }]}>
              {testingServer ? 'Testing Connection...' : 'Test & Save Server URL'}
            </Text>
          </Pressable>

          {serverFeedback && (
            <Text
              style={[
                styles.feedbackText,
                { color: serverVerified ? palette.success : palette.danger },
              ]}
            >
              {serverFeedback}
            </Text>
          )}
        </View>

        {/* Portal Credentials */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
            2. Portal Sign In
          </Text>

          <View style={styles.portalGrid}>
            {PORTAL_OPTIONS.map(option => {
              const selected = option.id === portalType;
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => setPortalType(option.id)}
                  style={[
                    styles.portalOption,
                    {
                      width: layout.portalOptionWidth,
                      borderColor: selected ? palette.primary : palette.border,
                      backgroundColor: selected ? palette.navy : palette.background,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.portalOptionText,
                      { color: selected ? '#F5F8FF' : palette.textSecondary },
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.inputLabel, { color: palette.textSecondary }]}>Email</Text>
          <TextInput
            accessibilityLabel="Corporate Email"
            value={email}
            onChangeText={setEmail}
            placeholder="operator@organization.com"
            placeholderTextColor={palette.textMuted}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            style={[
              styles.input,
              {
                borderColor: palette.border,
                backgroundColor: palette.background,
                color: palette.textPrimary,
              },
            ]}
          />

          <Text style={[styles.inputLabel, { color: palette.textSecondary }]}>Password</Text>
          <View
            style={[
              styles.passwordWrap,
              { borderColor: palette.border, backgroundColor: palette.background },
            ]}
          >
            <TextInput
              accessibilityLabel="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Enter password"
              placeholderTextColor={palette.textMuted}
              secureTextEntry={hidePassword}
              autoCapitalize="none"
              style={[styles.passwordInput, { color: palette.textPrimary }]}
            />
            <Pressable
              accessibilityLabel={hidePassword ? 'Show password' : 'Hide password'}
              onPress={() => setHidePassword(prev => !prev)}
              style={styles.eyeButton}
            >
              <Ionicons
                name={hidePassword ? 'eye-outline' : 'eye-off-outline'}
                size={18}
                color={palette.textMuted}
              />
            </Pressable>
          </View>

          <View style={styles.rowInputs}>
            <View style={styles.flex}>
              <Text style={[styles.inputLabel, { color: palette.textSecondary }]}>
                Org Slug (Optional)
              </Text>
              <TextInput
                accessibilityLabel="Organization Slug"
                value={orgSlug}
                onChangeText={setOrgSlug}
                placeholder="default"
                placeholderTextColor={palette.textMuted}
                autoCapitalize="none"
                style={[
                  styles.input,
                  {
                    borderColor: palette.border,
                    backgroundColor: palette.background,
                    color: palette.textPrimary,
                  },
                ]}
              />
            </View>
            <View style={styles.flex}>
              <Text style={[styles.inputLabel, { color: palette.textSecondary }]}>
                MFA TOTP (If Enabled)
              </Text>
              <TextInput
                accessibilityLabel="MFA Code"
                value={mfaCode}
                onChangeText={setMfaCode}
                placeholder="123456"
                placeholderTextColor={palette.textMuted}
                keyboardType="number-pad"
                maxLength={8}
                style={[
                  styles.input,
                  {
                    borderColor: palette.border,
                    backgroundColor: palette.background,
                    color: palette.textPrimary,
                  },
                ]}
              />
            </View>
          </View>

          {errorMsg && (
            <View
              accessibilityRole="alert"
              style={[styles.errorBox, { borderColor: palette.danger }]}
            >
              <Text style={[styles.errorText, { color: palette.danger }]}>{errorMsg}</Text>
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign In to SCRIBBLE-IT"
            disabled={submitting || isOffline}
            onPress={handleLogin}
            style={({ pressed }) => [
              styles.primaryBtn,
              {
                backgroundColor: pressed ? palette.primaryPressed : palette.primary,
                opacity: submitting || isOffline ? 0.65 : 1,
              },
            ]}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="lock-closed-outline" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.primaryBtnText}>
              {submitting ? 'Authenticating...' : 'Sign In Securely'}
            </Text>
          </Pressable>
        </View>

        <Text style={[styles.footerNote, { color: palette.textMuted }]}>
          Tokens encrypted in Android Keystore via expo-secure-store · App ID in.njuretech.scribbleit
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    paddingVertical: 18,
    paddingTop: 42,
    paddingBottom: 36,
    gap: 16,
  },
  serverPresetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  brandBanner: {
    borderRadius: 12,
    padding: 20,
    gap: 4,
  },
  brandName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#F5F8FF',
    letterSpacing: 0.5,
  },
  brandTagline: {
    fontSize: 13,
    fontWeight: '600',
    color: '#22D3EE',
  },
  brandOrg: {
    fontSize: 12,
    color: '#B0C2DC',
    marginTop: 2,
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  helperText: {
    fontSize: 12,
    lineHeight: 17,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  eyeButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  portalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  portalOption: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  portalOptionText: {
    fontSize: 12,
    fontWeight: '700',
  },
  secondaryBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: '600',
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
  },
  primaryBtn: {
    marginTop: 6,
    borderRadius: 8,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 11,
    lineHeight: 16,
  },
});
