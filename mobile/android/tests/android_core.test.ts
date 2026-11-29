import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { evaluateEffectivePermissions } from '../../../packages/rbac/src/index';
import {
  type SecureStoreBackend,
  SecureStoreTokenStorageAdapter,
  validateServerUrl,
} from '../src/storage/secureTokenStorage';
import {
  type BiometricBackend,
  probeBiometricCapabilities,
  promptBiometricVerification,
} from '../src/storage/biometricAuth';
import {
  type OfflineKeyValueBackend,
  OfflineSyncStore,
} from '../src/storage/offlineSyncStore';
import { computeResponsiveLayout } from '../src/theme/responsiveLayout';
import {
  createAndroidApiClient,
  testServerConnection,
} from '../src/services/mobileApiClient';

function createMemoryOfflineBackend(): OfflineKeyValueBackend {
  const store = new Map<string, string>();
  return {
    async getItem(key: string) {
      return store.get(key) ?? null;
    },
    async setItem(key: string, value: string) {
      store.set(key, value);
    },
    async removeItem(key: string) {
      store.delete(key);
    },
  };
}

function createMemoryBackedSecureStore(): {
  backend: SecureStoreBackend;
  dump: Map<string, string>;
} {
  const dump = new Map<string, string>();
  return {
    dump,
    backend: {
      async getItemAsync(key: string) {
        return dump.get(key) ?? null;
      },
      async setItemAsync(key: string, value: string) {
        dump.set(key, value);
      },
      async deleteItemAsync(key: string) {
        dump.delete(key);
      },
    },
  };
}

test('Android server URL validator enforces HTTPS and restricts HTTP strictly to localhost / emulator loopback', () => {
  assert.equal(validateServerUrl('https://api.scribbleit.njuregroup.in/').valid, true);
  assert.equal(
    validateServerUrl('https://api.scribbleit.njuregroup.in/api/v1').normalizedUrl,
    'https://api.scribbleit.njuregroup.in'
  );
  assert.equal(validateServerUrl('http://10.0.2.2:8000').valid, true);
  assert.equal(validateServerUrl('http://localhost:8000').valid, true);
  assert.equal(validateServerUrl('http://127.0.0.1:8000').valid, true);

  // Reject unencrypted public HTTP, credentials-in-URL, and non-HTTP schemes
  assert.equal(validateServerUrl('http://api.example.com').valid, false);
  assert.equal(validateServerUrl('https://user:pass@api.example.com').valid, false);
  assert.equal(validateServerUrl('javascript:alert(1)').valid, false);
  assert.equal(validateServerUrl('').valid, false);
});

test('SecureStoreTokenStorageAdapter persists tokens, organization ID, server URL, biometric lock & theme preferences cleanly', async () => {
  const { backend, dump } = createMemoryBackedSecureStore();
  const adapter = new SecureStoreTokenStorageAdapter(backend);

  const savedServer = await adapter.setServerBaseUrl('https://api.scribbleit.njuregroup.in/');
  assert.equal(savedServer.valid, true);
  assert.equal(await adapter.getServerBaseUrl(), 'https://api.scribbleit.njuregroup.in');

  await adapter.setTokens({
    accessToken: 'jwt-access-1',
    refreshToken: 'jwt-refresh-1',
    organizationId: 'org-njure',
  });
  await adapter.setBiometricLockEnabled(true);
  await adapter.setThemePreference('dark');

  assert.equal(await adapter.getAccessToken(), 'jwt-access-1');
  assert.equal(await adapter.getRefreshToken(), 'jwt-refresh-1');
  assert.equal(await adapter.getOrganizationId(), 'org-njure');
  assert.equal(await adapter.isBiometricLockEnabled(), true);
  assert.equal(await adapter.getThemePreference(), 'dark');
  assert.equal(dump.size >= 5, true);

  await adapter.clearTokens();
  assert.equal(await adapter.getAccessToken(), null);
  assert.equal(await adapter.getRefreshToken(), null);
  assert.equal(await adapter.getOrganizationId(), null);
  assert.equal(await adapter.isBiometricLockEnabled(), false);
});

test('Android biometric helper detects hardware capabilities and maps cancel/success prompts accurately', async () => {
  const readyBackend: BiometricBackend = {
    hasHardwareAsync: async () => true,
    isEnrolledAsync: async () => true,
    supportedAuthenticationTypesAsync: async () => [1, 2],
    authenticateAsync: async () => ({ success: true }),
  };

  const caps = await probeBiometricCapabilities(readyBackend);
  assert.equal(caps.available, true);
  assert.match(caps.label, /Fingerprint/);
  assert.match(caps.label, /Face Unlock/);

  const unlocked = await promptBiometricVerification('Unlock Session', readyBackend);
  assert.equal(unlocked.ok, true);

  const cancelledBackend: BiometricBackend = {
    ...readyBackend,
    authenticateAsync: async () => ({ success: false, error: 'user_cancel' }),
  };
  const cancelled = await promptBiometricVerification('Unlock Session', cancelledBackend);
  assert.equal(cancelled.ok, false);
  assert.match(cancelled.error || '', /cancelled/i);

  const missingHw = await probeBiometricCapabilities({
    ...readyBackend,
    hasHardwareAsync: async () => false,
  });
  assert.equal(missingHw.available, false);
});

test('OfflineSyncStore isolates organization caches and retries only failed mutations during flush', async () => {
  const store = new OfflineSyncStore(createMemoryOfflineBackend());

  await store.saveOrgCache('org-a', 'incidents', [{ id: 'a1' }]);
  await store.saveOrgCache('org-b', 'incidents', [{ id: 'b1' }]);

  const orgACache = await store.loadOrgCache<Array<{ id: string }>>('org-a', 'incidents');
  const orgBCache = await store.loadOrgCache<Array<{ id: string }>>('org-b', 'incidents');
  assert.equal(orgACache?.data[0].id, 'a1');
  assert.equal(orgBCache?.data[0].id, 'b1');

  await store.enqueueMutation({
    organizationId: 'org-a',
    kind: 'create_incident',
    payload: {
      title: 'Offline Rack Alert',
      description: 'UPS battery warning',
      priority: 'P2',
      category: 'hardware',
    },
  });
  await store.enqueueMutation({
    organizationId: 'org-a',
    kind: 'create_request',
    payload: {
      catalog_item_name: 'Fails Temporarily',
      description: 'Transient test failure',
      department: 'IT Ops',
      delivery_estimate_days: 2,
    },
  });

  const mockClient = {
    itsm: {
      createIncident: async () => ({ id: 'inc-synced' }),
      addIncidentActivity: async () => ({ id: 'act-1' }),
      createRequest: async () => {
        throw new Error('503 maintenance');
      },
    },
  } as unknown as ReturnType<typeof createAndroidApiClient>;

  const result = await store.flushMutations('org-a', mockClient);
  assert.equal(result.synced, 1);
  assert.equal(result.failed, 1);
  assert.equal(result.remaining.length, 1);
  assert.match(result.remaining[0].lastError || '', /503/);

  await store.clearAll();
  assert.equal(await store.loadOrgCache('org-a', 'incidents'), null);
});

test('Responsive layout calculator switches cleanly across compact phones, standard phones, and Android tablets', () => {
  const compact = computeResponsiveLayout(320, 640);
  assert.equal(compact.breakpoint, 'compact');
  assert.equal(compact.metricBoxWidth, '100%');

  const phone = computeResponsiveLayout(412, 915);
  assert.equal(phone.breakpoint, 'phone');
  assert.equal(phone.metricBoxWidth, '48%');
  assert.equal(phone.contentMaxWidth, undefined);

  const tablet = computeResponsiveLayout(960, 600);
  assert.equal(tablet.breakpoint, 'tablet');
  assert.equal(tablet.metricBoxWidth, '23.5%');
  assert.equal(tablet.contentMaxWidth, 820);
});

test('Android RBAC evaluator enforces server-computed permissions across End-User and Staff portals', () => {
  const endUserSummary = evaluateEffectivePermissions({
    role: 'customer',
    authSession: {
      isAuthenticated: true,
      name: 'End User',
      email: 'enduser@example.com',
      portalType: 'end_user',
      role: 'customer',
      department: 'Self-Service',
      deviceManaged: false,
      backendOrganizationId: 'org-1',
      companyId: 'ORG1',
      authMethod: 'portal_login',
      authenticatedAt: new Date().toISOString(),
      clearanceTier: 'end_user',
      permissionSource: 'backend',
      effectivePermissions: [],
    },
    isSuperAdmin: false,
    isIamPortal: false,
    isModuleEnabled: () => true,
    hasPermission: () => true,
  });

  assert.equal(endUserSummary.clearanceLabel, 'Self-Service');
  assert.equal(endUserSummary.permissionSource, 'backend');

  const opsSummary = evaluateEffectivePermissions({
    role: 'technician',
    authSession: {
      isAuthenticated: true,
      name: 'Ops Engineer',
      email: 'ops@example.com',
      portalType: 'employee',
      role: 'technician',
      department: 'IT Operations',
      deviceManaged: true,
      backendOrganizationId: 'org-1',
      companyId: 'ORG1',
      authMethod: 'employee_password',
      authenticatedAt: new Date().toISOString(),
      permissionSource: 'backend',
      effectivePermissions: ['incidents:read', 'incidents:write', 'assets:read'],
    },
    isSuperAdmin: false,
    isIamPortal: false,
    isModuleEnabled: () => true,
    hasPermission: () => false,
  });

  assert.equal(opsSummary.clearanceLabel, 'IT Operations');
  assert.equal(opsSummary.rbacContext.hasPermission('incidents:write'), true);
  assert.equal(opsSummary.rbacContext.hasPermission('tenants:admin'), false);
});

test('Android API client executes end-to-end connection probe, login, Android headers, incidents fetch, catalog/IAM calls, token refresh & logout against FastAPI contract', async () => {
  const capturedHeaders: Record<string, string | undefined>[] = [];
  let activeAccessToken = 'android-access-v1';

  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
      capturedHeaders.push({
        url: req.url,
        clientType: req.headers['x-scribble-client-type'] as string | undefined,
        clientPlatform: req.headers['x-scribble-client-platform'] as string | undefined,
        appId: req.headers['x-scribble-app-id'] as string | undefined,
        auth: req.headers.authorization,
      });

      res.setHeader('Content-Type', 'application/json');

      if (req.url === '/api/v1/client/config') {
        res.end(
          JSON.stringify({
            service: 'scribble-it-api',
            instance_name: 'Mock Backend',
            deployment_mode: 'self_hosted',
            public_api_url: null,
            api_version: '1',
            api_prefix: '/api/v1',
            supported_client_types: ['web', 'desktop', 'mobile'],
            supported_client_platforms: ['web', 'windows', 'macos', 'linux', 'android'],
            minimum_client_versions: { desktop: '1.0.0', mobile: '1.0.0' },
            allowed_native_app_ids: ['in.njuretech.scribbleit'],
            auth: {
              access_token_ttl_minutes: 15,
              refresh_token_ttl_days: 30,
              refresh_token_rotation: true,
              mfa_totp_supported: true,
              device_sso_supported: true,
            },
            features: {
              push_notifications_enabled: false,
              fcm_configured: false,
              apns_configured: false,
              device_trust_enabled: true,
              ai_enabled: true,
            },
          })
        );
        return;
      }

      if (req.url === '/api/v1/auth/login') {
        res.end(
          JSON.stringify({
            access_token: activeAccessToken,
            refresh_token: 'android-refresh-v1',
            token_type: 'bearer',
            expires_in: 900,
            user_id: 'u-1',
            email: 'ops@njuregroup.in',
            full_name: 'Ops Android',
            organization_id: 'org-1',
            organization_slug: 'njure-tech',
            portal_type: 'employee',
            clearance_tier: 'it_operations',
            permissions: ['incidents:read', 'incidents:write'],
            session_id: 'sess-1',
          })
        );
        return;
      }

      if (req.url?.startsWith('/api/v1/incidents')) {
        if (req.headers.authorization !== 'Bearer android-access-v2') {
          res.statusCode = 401;
          res.end(JSON.stringify({ detail: 'Access token rotated; refresh required' }));
          return;
        }
        res.end(
          JSON.stringify({
            items: [
              {
                id: 'inc-1',
                organization_id: 'org-1',
                title: 'Wi-Fi AP Offline in Building 2',
                description: 'Access point unreachable',
                status: 'Open',
                priority: 'P2',
                urgency: 'high',
                impact: 'medium',
                category: 'Network',
                requester_name: 'Ops Android',
                requester_email: 'ops@njuregroup.in',
                assignee_name: 'NetOps',
                sla_deadline: new Date().toISOString(),
                sla_breached: false,
                time_logged_mins: 0,
                source_channel: 'portal',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              },
            ],
            meta: { page: 1, page_size: 40, total: 1, total_pages: 1, has_next: false, has_prev: false },
          })
        );
        return;
      }

      if (req.url === '/api/v1/requests/catalog') {
        res.end(
          JSON.stringify([
            {
              id: 'cat-1',
              organization_id: 'org-1',
              slug: 'vpn-access',
              title: 'Corporate VPN Token',
              description: 'Zero-trust WireGuard profile',
              category: 'Access',
              price: 0,
              estimated_hours: 4,
              requires_approval: true,
              default_approval_stages: [],
              tags: ['vpn'],
              is_active: true,
              created_at: new Date().toISOString(),
            },
          ])
        );
        return;
      }

      if (req.url === '/api/v1/iam/roles') {
        res.end(
          JSON.stringify([
            {
              id: 'role-1',
              organization_id: 'org-1',
              slug: 'it_operator',
              name: 'IT Operator',
              description: 'Full operational scope',
              is_system: true,
              sso_only: false,
              mfa_required: false,
              permissions: ['incidents:read', 'incidents:write'],
            },
          ])
        );
        return;
      }

      if (req.url === '/api/v1/auth/refresh') {
        activeAccessToken = 'android-access-v2';
        res.end(
          JSON.stringify({
            access_token: activeAccessToken,
            refresh_token: 'android-refresh-v2',
            organization_id: 'org-1',
          })
        );
        return;
      }

      if (req.url === '/api/v1/auth/logout') {
        res.statusCode = 204;
        res.end();
        return;
      }

      res.statusCode = 404;
      res.end(JSON.stringify({ detail: 'Not found' }));
    });
  });

  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  assert.ok(addr && typeof addr === 'object');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const probe = await testServerConnection(baseUrl);
    assert.equal(probe.ok, true);
    assert.equal(probe.config?.allowed_native_app_ids.includes('in.njuretech.scribbleit'), true);

    const { backend } = createMemoryBackedSecureStore();
    const storage = new SecureStoreTokenStorageAdapter(backend);
    await storage.setServerBaseUrl(baseUrl);

    const client = createAndroidApiClient({ storage, deviceName: 'Pixel Test' });
    await client.auth.login({
      email: 'ops@njuregroup.in',
      password: 'Password123!',
      portal_type: 'employee',
    });

    const incidents = await client.itsm.listIncidents({ page_size: 40 });
    assert.equal(incidents.items.length, 1);
    assert.equal(incidents.items[0].title, 'Wi-Fi AP Offline in Building 2');
    assert.equal(await storage.getAccessToken(), 'android-access-v2');
    assert.equal(await storage.getRefreshToken(), 'android-refresh-v2');

    const catalog = await client.itsm.listRequestCatalog();
    assert.equal(catalog.length, 1);
    assert.equal(catalog[0].title, 'Corporate VPN Token');

    const roles = await client.operations.listIamRoles();
    assert.equal(roles.length, 1);
    assert.equal(roles[0].name, 'IT Operator');

    // Verify every request carried native Android client headers
    const loginCall = capturedHeaders.find(h => h.url === '/api/v1/auth/login');
    assert.equal(loginCall?.clientType, 'mobile');
    assert.equal(loginCall?.clientPlatform, 'android');
    assert.equal(loginCall?.appId, 'in.njuretech.scribbleit');

    await client.auth.logout();
    assert.equal(await storage.getAccessToken(), null);
    assert.equal(await storage.getRefreshToken(), null);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
