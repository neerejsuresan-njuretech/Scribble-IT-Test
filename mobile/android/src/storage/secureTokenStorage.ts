import type { TokenStorageAdapter, TokenUpdateParams } from '@scribble-it/api-client';

export interface SecureStoreBackend {
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

const KEYS = {
  accessToken: 'scribble_it.android.access_token',
  refreshToken: 'scribble_it.android.refresh_token',
  organizationId: 'scribble_it.android.organization_id',
  serverBaseUrl: 'scribble_it.android.server_base_url',
  deviceName: 'scribble_it.android.device_name',
  biometricLock: 'scribble_it.android.biometric_lock',
  themePreference: 'scribble_it.android.theme_preference',
} as const;

const LOOPBACK_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '::1',
  '[::1]',
  '10.0.2.2', // Android Studio Emulator -> host loopback
  '10.0.3.2', // Genymotion Emulator -> host loopback
]);

export interface ServerUrlValidationResult {
  valid: boolean;
  normalizedUrl: string;
  error?: string;
}

/**
 * Validates server endpoint input for SCRIBBLE-IT Android.
 * Production endpoints MUST use HTTPS. Plaintext HTTP is restricted strictly
 * to localhost / Android emulator loopback addresses for local development.
 */
export function validateServerUrl(rawInput: string | null | undefined): ServerUrlValidationResult {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return { valid: false, normalizedUrl: '', error: 'Server URL is required.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, normalizedUrl: '', error: 'Enter a valid full URL (e.g. https://api.example.com).' };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'Embedded URL credentials are not permitted.',
    };
  }

  const protocol = parsed.protocol.toLowerCase();
  const hostname = parsed.hostname.toLowerCase();

  if (protocol === 'https:') {
    const clean = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '').replace(/\/api\/v1$/i, '');
    return { valid: true, normalizedUrl: clean };
  }

  if (protocol === 'http:' && LOOPBACK_HOSTS.has(hostname)) {
    const clean = `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '').replace(/\/api\/v1$/i, '');
    return { valid: true, normalizedUrl: clean };
  }

  if (protocol === 'http:') {
    return {
      valid: false,
      normalizedUrl: '',
      error: 'HTTPS is required for remote SCRIBBLE-IT servers. Plaintext HTTP is allowed only for localhost or Android emulator (10.0.2.2).',
    };
  }

  return {
    valid: false,
    normalizedUrl: '',
    error: 'Unsupported URL scheme. Use HTTPS.',
  };
}

/**
 * Android Keystore-backed TokenStorageAdapter implementing the shared @scribble-it/api-client
 * storage interface while caching values in memory for instant request header injection.
 */
export class SecureStoreTokenStorageAdapter implements TokenStorageAdapter {
  private readonly store: SecureStoreBackend;
  private cachedAccess: string | null = null;
  private cachedRefresh: string | null = null;
  private cachedOrgId: string | null = null;
  private cachedBaseUrl: string | null = null;

  constructor(store: SecureStoreBackend) {
    this.store = store;
  }

  async getAccessToken(): Promise<string | null> {
    if (this.cachedAccess) return this.cachedAccess;
    const stored = await this.store.getItemAsync(KEYS.accessToken);
    this.cachedAccess = stored || null;
    return this.cachedAccess;
  }

  async getRefreshToken(): Promise<string | null> {
    if (this.cachedRefresh) return this.cachedRefresh;
    const stored = await this.store.getItemAsync(KEYS.refreshToken);
    this.cachedRefresh = stored || null;
    return this.cachedRefresh;
  }

  async getOrganizationId(): Promise<string | null> {
    if (this.cachedOrgId) return this.cachedOrgId;
    const stored = await this.store.getItemAsync(KEYS.organizationId);
    this.cachedOrgId = stored || null;
    return this.cachedOrgId;
  }

  async setTokens(params: TokenUpdateParams): Promise<void> {
    this.cachedAccess = params.accessToken;
    if (params.accessToken) {
      await this.store.setItemAsync(KEYS.accessToken, params.accessToken);
    } else {
      await this.store.deleteItemAsync(KEYS.accessToken);
    }

    if (params.refreshToken !== undefined) {
      this.cachedRefresh = params.refreshToken;
      if (params.refreshToken) {
        await this.store.setItemAsync(KEYS.refreshToken, params.refreshToken);
      } else {
        await this.store.deleteItemAsync(KEYS.refreshToken);
      }
    }

    if (params.organizationId !== undefined) {
      this.cachedOrgId = params.organizationId;
      if (params.organizationId) {
        await this.store.setItemAsync(KEYS.organizationId, params.organizationId);
      } else {
        await this.store.deleteItemAsync(KEYS.organizationId);
      }
    }
  }

  async clearTokens(): Promise<void> {
    this.cachedAccess = null;
    this.cachedRefresh = null;
    this.cachedOrgId = null;
    await Promise.all([
      this.store.deleteItemAsync(KEYS.accessToken),
      this.store.deleteItemAsync(KEYS.refreshToken),
      this.store.deleteItemAsync(KEYS.organizationId),
      this.store.deleteItemAsync(KEYS.biometricLock),
    ]);
  }

  async getServerBaseUrl(): Promise<string> {
    if (this.cachedBaseUrl) return this.cachedBaseUrl;
    const stored = await this.store.getItemAsync(KEYS.serverBaseUrl);
    if (stored) {
      const check = validateServerUrl(stored);
      if (check.valid) {
        this.cachedBaseUrl = check.normalizedUrl;
        return check.normalizedUrl;
      }
    }
    return '';
  }

  async setServerBaseUrl(rawUrl: string): Promise<ServerUrlValidationResult> {
    const check = validateServerUrl(rawUrl);
    if (!check.valid) return check;
    this.cachedBaseUrl = check.normalizedUrl;
    await this.store.setItemAsync(KEYS.serverBaseUrl, check.normalizedUrl);
    return check;
  }

  async clearServerBaseUrl(): Promise<void> {
    this.cachedBaseUrl = null;
    await this.store.deleteItemAsync(KEYS.serverBaseUrl);
  }

  async getOrCreateDeviceName(fallbackLabel = 'Android Mobile Client'): Promise<string> {
    const existing = await this.store.getItemAsync(KEYS.deviceName);
    if (existing) return existing;
    await this.store.setItemAsync(KEYS.deviceName, fallbackLabel);
    return fallbackLabel;
  }

  async isBiometricLockEnabled(): Promise<boolean> {
    const raw = await this.store.getItemAsync(KEYS.biometricLock);
    return raw === 'true';
  }

  async setBiometricLockEnabled(enabled: boolean): Promise<void> {
    if (enabled) {
      await this.store.setItemAsync(KEYS.biometricLock, 'true');
    } else {
      await this.store.deleteItemAsync(KEYS.biometricLock);
    }
  }

  async getThemePreference(): Promise<'system' | 'dark' | 'light'> {
    const raw = await this.store.getItemAsync(KEYS.themePreference);
    if (raw === 'dark' || raw === 'light' || raw === 'system') return raw;
    return 'system';
  }

  async setThemePreference(mode: 'system' | 'dark' | 'light'): Promise<void> {
    await this.store.setItemAsync(KEYS.themePreference, mode);
  }
}

export async function createExpoSecureStoreAdapter(): Promise<SecureStoreTokenStorageAdapter> {
  const SecureStore = await import('expo-secure-store');
  return new SecureStoreTokenStorageAdapter({
    getItemAsync: key => SecureStore.getItemAsync(key),
    setItemAsync: (key, value) => SecureStore.setItemAsync(key, value),
    deleteItemAsync: key => SecureStore.deleteItemAsync(key),
  });
}
