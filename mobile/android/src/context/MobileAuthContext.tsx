import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Constants from 'expo-constants';
import { AppState, type AppStateStatus, Platform } from 'react-native';
import * as Network from 'expo-network';
import type { ScribbleApiClient } from '@scribble-it/api-client';
import {
  type EffectivePermissionsSummary,
  evaluateEffectivePermissions,
} from '@scribble-it/rbac';
import type {
  AuthPortalType,
  AuthSession,
  BackendMeResponse,
  BackendOrganizationDto,
  FreeITSMModuleId,
  IamPermissionScope,
  Role,
} from '@scribble-it/types';
import {
  type SecureStoreTokenStorageAdapter,
  createExpoSecureStoreAdapter,
  validateServerUrl,
} from '../storage/secureTokenStorage';
import {
  type BiometricCapabilities,
  probeBiometricCapabilities,
  promptBiometricVerification,
} from '../storage/biometricAuth';
import {
  type NewOfflineMutationInput,
  type OfflineMutation,
  OfflineSyncStore,
  createAsyncStorageBackend,
} from '../storage/offlineSyncStore';
import {
  createAndroidApiClient,
  formatMobileApiError,
  testServerConnection,
} from '../services/mobileApiClient';
import { ThemePreferenceContext, type ThemePreferenceMode } from '../theme/brandTheme';

export interface MobileAuthContextValue {
  isBootstrapping: boolean;
  isOffline: boolean;
  serverBaseUrl: string;
  storageReady: boolean;
  apiClient: ScribbleApiClient | null;
  session: AuthSession | null;
  me: BackendMeResponse | null;
  organizations: BackendOrganizationDto[];
  activeOrganization: BackendOrganizationDto | null;
  rbac: EffectivePermissionsSummary;
  themePreference: ThemePreferenceMode;
  setThemePreference: (mode: ThemePreferenceMode) => Promise<void>;
  biometricCapabilities: BiometricCapabilities;
  biometricLockEnabled: boolean;
  isBiometricLocked: boolean;
  setBiometricLock: (enabled: boolean) => Promise<{ ok: boolean; error?: string }>;
  unlockWithBiometrics: () => Promise<{ ok: boolean; error?: string }>;
  offlineStore: OfflineSyncStore | null;
  pendingMutations: OfflineMutation[];
  pendingSyncCount: number;
  isSyncing: boolean;
  lastSyncMessage: string | null;
  queueOfflineMutation: (input: Omit<NewOfflineMutationInput, 'organizationId'>) => Promise<OfflineMutation | null>;
  syncPendingMutations: () => Promise<{ synced: number; failed: number }>;
  hasScope: (scope: IamPermissionScope) => boolean;
  isModuleEnabled: (moduleId: FreeITSMModuleId) => boolean;
  updateServerUrl: (rawUrl: string) => Promise<{ ok: boolean; normalizedUrl?: string; error?: string }>;
  signIn: (params: {
    portalType: AuthPortalType;
    email: string;
    password: string;
    mfaCode?: string;
    organizationSlug?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  switchOrganization: (organizationId: string) => Promise<{ ok: boolean; error?: string }>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const MobileAuthContext = createContext<MobileAuthContextValue | null>(null);

function deriveRoleFromMe(me: BackendMeResponse): Role {
  if (me.is_super_admin) return 'admin';
  if (me.portal_type === 'end_user') return 'customer';
  return 'technician';
}

function deriveAuthMethodFromPortal(
  portalType: AuthPortalType
): AuthSession['authMethod'] {
  if (portalType === 'super_admin') return 'admin_credentials';
  if (portalType === 'iam') return 'iam_credentials';
  if (portalType === 'end_user') return 'portal_login';
  return 'employee_password';
}

function buildSessionFromMe(me: BackendMeResponse): AuthSession {
  return {
    isAuthenticated: true,
    portalType: me.portal_type,
    role: deriveRoleFromMe(me),
    name: me.full_name,
    email: me.email,
    department: me.clearance_tier || 'IT Operations',
    authMethod: deriveAuthMethodFromPortal(me.portal_type),
    deviceManaged: Boolean(me.device_managed),
    deviceId: me.device_id || undefined,
    companyId: me.organization_slug || me.organization_id,
    effectivePermissions: me.permissions,
    clearanceTier: me.clearance_tier,
    backendSessionId: me.session_id,
    backendOrganizationId: me.organization_id,
    permissionSource: 'backend',
    authenticatedAt: new Date().toISOString(),
  };
}

export const MobileAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const storageRef = useRef<SecureStoreTokenStorageAdapter | null>(null);
  const offlineStoreRef = useRef<OfflineSyncStore | null>(null);
  const prevOfflineRef = useRef<boolean | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const [apiClient, setApiClient] = useState<ScribbleApiClient | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [serverBaseUrl, setServerBaseUrl] = useState('');
  const [me, setMe] = useState<BackendMeResponse | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [organizations, setOrganizations] = useState<BackendOrganizationDto[]>([]);

  const [themePreference, setThemePreferenceState] = useState<ThemePreferenceMode>('system');
  const [biometricCapabilities, setBiometricCapabilities] = useState<BiometricCapabilities>({
    hasHardware: false,
    isEnrolled: false,
    available: false,
    label: 'Checking device biometrics...',
  });
  const [biometricLockEnabled, setBiometricLockEnabled] = useState(false);
  const [isBiometricLocked, setIsBiometricLocked] = useState(false);

  const [pendingMutations, setPendingMutations] = useState<OfflineMutation[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncMessage, setLastSyncMessage] = useState<string | null>(null);

  const refreshPendingMutations = useCallback(async (orgId?: string) => {
    const store = offlineStoreRef.current;
    if (!store || !orgId) {
      setPendingMutations([]);
      return;
    }
    const list = await store.listMutations(orgId);
    setPendingMutations(list);
  }, []);

  const hydrateAuthenticatedContext = useCallback(
    async (client: ScribbleApiClient) => {
      const profile = await client.auth.me();
      let orgList: BackendOrganizationDto[] = [];
      try {
        orgList = await client.auth.listOrganizations();
      } catch {
        orgList = [];
      }
      setMe(profile);
      setOrganizations(orgList);
      setSession(buildSessionFromMe(profile));
      await refreshPendingMutations(profile.organization_id);
      if (offlineStoreRef.current) {
        await offlineStoreRef.current.saveOrgCache(profile.organization_id, 'profile', profile);
      }
    },
    [refreshPendingMutations]
  );

  // Connectivity polling via expo-network
  useEffect(() => {
    let active = true;
    const checkConnectivity = async () => {
      try {
        const state = await Network.getNetworkStateAsync();
        if (active) {
          setIsOffline(state.isConnected === false || state.isInternetReachable === false);
        }
      } catch {
        // Ignore on unsupported simulators
      }
    };
    void checkConnectivity();
    const timer = setInterval(() => {
      void checkConnectivity();
    }, 8000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  // Re-lock session when returning from background if biometric lock is enabled
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (
        (appStateRef.current === 'background' || appStateRef.current === 'inactive') &&
        nextState === 'active' &&
        session?.isAuthenticated &&
        biometricLockEnabled
      ) {
        setIsBiometricLocked(true);
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, [session?.isAuthenticated, biometricLockEnabled]);

  // Initialize SecureStore, AsyncStorage Offline Store, Biometrics & Session Restore
  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      try {
        const [storage, kvBackend, bioCaps] = await Promise.all([
          createExpoSecureStoreAdapter(),
          createAsyncStorageBackend(),
          probeBiometricCapabilities(),
        ]);
        storageRef.current = storage;
        offlineStoreRef.current = new OfflineSyncStore(kvBackend);

        if (mounted) {
          setBiometricCapabilities(bioCaps);
        }

        const [savedTheme, savedBioLock] = await Promise.all([
          storage.getThemePreference(),
          storage.isBiometricLockEnabled(),
        ]);
        if (mounted) {
          setThemePreferenceState(savedTheme);
          setBiometricLockEnabled(Boolean(savedBioLock && bioCaps.available));
        }

        const deviceModel = Platform.OS === 'android' ? 'SCRIBBLE-IT Android' : 'Mobile Client';
        const deviceName = await storage.getOrCreateDeviceName(deviceModel);

        let configuredUrl = await storage.getServerBaseUrl();
        if (!configuredUrl) {
          const envDefault =
            (Constants.expoConfig?.extra?.defaultApiBaseUrl as string | undefined) || '';
          if (envDefault) {
            const check = validateServerUrl(envDefault);
            if (check.valid) {
              await storage.setServerBaseUrl(check.normalizedUrl);
              configuredUrl = check.normalizedUrl;
            }
          }
        }

        const client = createAndroidApiClient({ storage, deviceName });
        client.http.setOnSessionExpired(() => {
          if (!mounted) return;
          setMe(null);
          setSession(null);
          setOrganizations([]);
          setIsBiometricLocked(false);
        });

        if (!mounted) return;
        setServerBaseUrl(configuredUrl);
        setApiClient(client);

        const existingToken = await storage.getAccessToken();
        const existingRefresh = await storage.getRefreshToken();
        const existingOrgId = await storage.getOrganizationId();
        if (configuredUrl && (existingToken || existingRefresh)) {
          try {
            if (savedBioLock && bioCaps.available && mounted) {
              setIsBiometricLocked(true);
            }
            await hydrateAuthenticatedContext(client);
          } catch {
            // If offline on startup with cached profile for the active org, allow read-only offline restore
            if (existingOrgId && offlineStoreRef.current) {
              const cachedProfile = await offlineStoreRef.current.loadOrgCache<BackendMeResponse>(
                existingOrgId,
                'profile'
              );
              if (cachedProfile && mounted) {
                setMe(cachedProfile.data);
                setSession(buildSessionFromMe(cachedProfile.data));
                await refreshPendingMutations(existingOrgId);
                return;
              }
            }
            await storage.clearTokens();
            if (mounted) {
              setMe(null);
              setSession(null);
              setOrganizations([]);
              setIsBiometricLocked(false);
            }
          }
        }
      } finally {
        if (mounted) setIsBootstrapping(false);
      }
    };

    void bootstrap();
    return () => {
      mounted = false;
    };
  }, [hydrateAuthenticatedContext, refreshPendingMutations]);

  const syncPendingMutations = useCallback(async () => {
    const store = offlineStoreRef.current;
    const orgId = session?.backendOrganizationId || me?.organization_id;
    if (!store || !apiClient || !orgId || isOffline || isSyncing) {
      return { synced: 0, failed: 0 };
    }
    setIsSyncing(true);
    try {
      const result = await store.flushMutations(orgId, apiClient);
      setPendingMutations(result.remaining);
      if (result.synced > 0 || result.failed > 0) {
        setLastSyncMessage(
          result.failed > 0
            ? `Synced ${result.synced} item(s); ${result.failed} still pending retry.`
            : `Synchronized ${result.synced} offline item(s) successfully.`
        );
      }
      return { synced: result.synced, failed: result.failed };
    } finally {
      setIsSyncing(false);
    }
  }, [apiClient, session?.backendOrganizationId, me?.organization_id, isOffline, isSyncing]);

  // Auto-flush queued mutations when reconnecting online
  useEffect(() => {
    if (prevOfflineRef.current === true && isOffline === false && session?.isAuthenticated) {
      void syncPendingMutations();
    }
    prevOfflineRef.current = isOffline;
  }, [isOffline, session?.isAuthenticated, syncPendingMutations]);

  const queueOfflineMutation = useCallback(
    async (input: Omit<NewOfflineMutationInput, 'organizationId'>) => {
      const store = offlineStoreRef.current;
      const orgId = session?.backendOrganizationId || me?.organization_id;
      if (!store || !orgId) return null;
      const created = await store.enqueueMutation({
        ...input,
        organizationId: orgId,
      } as NewOfflineMutationInput);
      const list = await store.listMutations(orgId);
      setPendingMutations(list);
      return created;
    },
    [session?.backendOrganizationId, me?.organization_id]
  );

  const setThemePreference = useCallback(async (mode: ThemePreferenceMode) => {
    setThemePreferenceState(mode);
    await storageRef.current?.setThemePreference(mode);
  }, []);

  const setBiometricLock = useCallback(async (enabled: boolean) => {
    if (enabled) {
      const caps = await probeBiometricCapabilities();
      setBiometricCapabilities(caps);
      if (!caps.available) {
        return { ok: false, error: caps.label };
      }
      const check = await promptBiometricVerification('Confirm biometrics to enable App Lock');
      if (!check.ok) {
        return { ok: false, error: check.error || 'Verification failed.' };
      }
    }
    await storageRef.current?.setBiometricLockEnabled(enabled);
    setBiometricLockEnabled(enabled);
    if (!enabled) setIsBiometricLocked(false);
    return { ok: true };
  }, []);

  const unlockWithBiometrics = useCallback(async () => {
    const res = await promptBiometricVerification('Unlock SCRIBBLE-IT Enterprise Workspace');
    if (res.ok) {
      setIsBiometricLocked(false);
      return { ok: true };
    }
    return { ok: false, error: res.error || 'Biometric unlock failed.' };
  }, []);

  const updateServerUrl = useCallback(async (rawUrl: string) => {
    const storage = storageRef.current;
    if (!storage) return { ok: false, error: 'SecureStore is still initializing.' };
    const result = await testServerConnection(rawUrl);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }
    const saveCheck = await storage.setServerBaseUrl(result.normalizedUrl);
    if (!saveCheck.valid) {
      return { ok: false, error: saveCheck.error };
    }
    setServerBaseUrl(saveCheck.normalizedUrl);
    return { ok: true, normalizedUrl: saveCheck.normalizedUrl };
  }, []);

  const signIn = useCallback(
    async (params: {
      portalType: AuthPortalType;
      email: string;
      password: string;
      mfaCode?: string;
      organizationSlug?: string;
    }) => {
      const storage = storageRef.current;
      if (!storage || !apiClient) {
        return { ok: false, error: 'Client not ready yet.' };
      }
      const activeServer = await storage.getServerBaseUrl();
      if (!activeServer) {
        return { ok: false, error: 'Configure and test your SCRIBBLE-IT Server URL first.' };
      }
      try {
        await apiClient.auth.login({
          email: params.email.trim(),
          password: params.password,
          portal_type: params.portalType,
          totp_code: params.mfaCode?.trim() || undefined,
          organization_slug: params.organizationSlug?.trim() || undefined,
        });
        setIsBiometricLocked(false);
        await hydrateAuthenticatedContext(apiClient);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatMobileApiError(err, 'Unable to sign in.') };
      }
    },
    [apiClient, hydrateAuthenticatedContext]
  );

  const switchOrganization = useCallback(
    async (organizationId: string) => {
      if (!apiClient) return { ok: false, error: 'Client unavailable' };
      try {
        await apiClient.auth.switchOrganization(organizationId);
        await hydrateAuthenticatedContext(apiClient);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: formatMobileApiError(err, 'Unable to switch organization.') };
      }
    },
    [apiClient, hydrateAuthenticatedContext]
  );

  const refreshProfile = useCallback(async () => {
    if (!apiClient) return;
    await hydrateAuthenticatedContext(apiClient);
  }, [apiClient, hydrateAuthenticatedContext]);

  const signOut = useCallback(async () => {
    try {
      if (apiClient) {
        await apiClient.auth.logout();
      }
    } catch {
      await storageRef.current?.clearTokens();
    } finally {
      await offlineStoreRef.current?.clearAll();
      setMe(null);
      setSession(null);
      setOrganizations([]);
      setPendingMutations([]);
      setIsBiometricLocked(false);
      setBiometricLockEnabled(false);
    }
  }, [apiClient]);

  const activeOrganization = useMemo(() => {
    if (!organizations.length) return null;
    const orgId = session?.backendOrganizationId || me?.organization_id;
    if (orgId) {
      return organizations.find(o => o.id === orgId) || organizations[0];
    }
    return organizations[0];
  }, [organizations, session?.backendOrganizationId, me?.organization_id]);

  const isModuleEnabled = useCallback(
    (moduleId: FreeITSMModuleId) => {
      if (!activeOrganization?.enabled_modules) return true;
      const val = activeOrganization.enabled_modules[moduleId];
      return val !== false;
    },
    [activeOrganization]
  );

  const hasScope = useCallback(
    (scope: IamPermissionScope) => {
      if (!session) return false;
      if (me?.is_super_admin || session.portalType === 'super_admin') return true;
      return Boolean(session.effectivePermissions?.includes(scope));
    },
    [session, me]
  );

  const rbac = useMemo(
    () =>
      evaluateEffectivePermissions({
        role: session?.role || 'customer',
        authSession: session,
        isSuperAdmin: Boolean(me?.is_super_admin || session?.portalType === 'super_admin'),
        isIamPortal: Boolean(me?.is_iam_portal || session?.portalType === 'iam'),
        isModuleEnabled,
        hasPermission: hasScope,
      }),
    [session, me, isModuleEnabled, hasScope]
  );

  const value: MobileAuthContextValue = {
    isBootstrapping,
    isOffline,
    serverBaseUrl,
    storageReady: Boolean(storageRef.current),
    apiClient,
    session,
    me,
    organizations,
    activeOrganization,
    rbac,
    themePreference,
    setThemePreference,
    biometricCapabilities,
    biometricLockEnabled,
    isBiometricLocked,
    setBiometricLock,
    unlockWithBiometrics,
    offlineStore: offlineStoreRef.current,
    pendingMutations,
    pendingSyncCount: pendingMutations.length,
    isSyncing,
    lastSyncMessage,
    queueOfflineMutation,
    syncPendingMutations,
    hasScope,
    isModuleEnabled,
    updateServerUrl,
    signIn,
    switchOrganization,
    refreshProfile,
    signOut,
  };

  return (
    <ThemePreferenceContext.Provider value={themePreference}>
      <MobileAuthContext.Provider value={value}>{children}</MobileAuthContext.Provider>
    </ThemePreferenceContext.Provider>
  );
};

export function useMobileAuth(): MobileAuthContextValue {
  const ctx = useContext(MobileAuthContext);
  if (!ctx) {
    throw new Error('useMobileAuth must be used inside MobileAuthProvider');
  }
  return ctx;
}
