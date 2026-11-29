import {
  ApiError,
  type ScribbleApiClient,
  createScribbleApiClient,
  normalizeFastApiBaseUrl,
} from '@scribble-it/api-client';
import type { ClientConfigDto, ClientMetadataDto } from '@scribble-it/types';
import {
  type SecureStoreTokenStorageAdapter,
  validateServerUrl,
} from '../storage/secureTokenStorage';

export const ANDROID_APP_ID = 'in.njuretech.scribbleit';
export const ANDROID_APP_VERSION = '1.0.0';

export function createAndroidClientMetadata(deviceName = 'Android Device'): ClientMetadataDto {
  return {
    client_type: 'mobile',
    client_platform: 'android',
    app_version: ANDROID_APP_VERSION,
    app_id: ANDROID_APP_ID,
    device_name: deviceName,
  };
}

export function createAndroidApiClient(params: {
  storage: SecureStoreTokenStorageAdapter;
  deviceName?: string;
  fetchImpl?: typeof fetch;
}): ScribbleApiClient {
  return createScribbleApiClient({
    tokenStorage: params.storage,
    baseUrlProvider: () => params.storage.getServerBaseUrl(),
    clientMetadata: createAndroidClientMetadata(params.deviceName),
    fetchImpl: params.fetchImpl,
  });
}

export async function testServerConnection(
  rawUrl: string,
  fetchImpl: typeof fetch = fetch
): Promise<{ ok: boolean; normalizedUrl: string; config?: ClientConfigDto; error?: string }> {
  const validation = validateServerUrl(rawUrl);
  if (!validation.valid) {
    return {
      ok: false,
      normalizedUrl: '',
      error: validation.error || 'Invalid server URL.',
    };
  }

  const endpoint = `${normalizeFastApiBaseUrl(validation.normalizedUrl)}/client/config`;
  try {
    const response = await fetchImpl(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'X-Scribble-Client-Type': 'mobile',
        'X-Scribble-Client-Platform': 'android',
        'X-Scribble-App-Id': ANDROID_APP_ID,
        'X-Scribble-App-Version': ANDROID_APP_VERSION,
      },
    });
    if (!response.ok) {
      return {
        ok: false,
        normalizedUrl: validation.normalizedUrl,
        error: `Server responded with HTTP ${response.status}. Verify the base URL points to your SCRIBBLE-IT backend.`,
      };
    }
    const config = (await response.json()) as ClientConfigDto;
    return {
      ok: true,
      normalizedUrl: validation.normalizedUrl,
      config,
    };
  } catch (err) {
    return {
      ok: false,
      normalizedUrl: validation.normalizedUrl,
      error:
        err instanceof Error
          ? `Unable to reach server: ${err.message}`
          : 'Network error connecting to SCRIBBLE-IT backend.',
    };
  }
}

export function formatMobileApiError(err: unknown, fallback = 'Operation failed'): string {
  if (err instanceof ApiError) {
    if (err.status === 401) return 'Session expired or invalid credentials. Please sign in again.';
    if (err.status === 403) return 'Permission denied by organization RBAC policy.';
    if (err.status === 423) return 'Account temporarily locked due to repeated failed attempts.';
    if (err.status === 429) return 'Rate limit exceeded. Please wait briefly before retrying.';
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}
