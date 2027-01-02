import { createAiApi } from './aiApi';
import { createAuthApi } from './authApi';
import { createBillingApi } from './billingApi';
import { createCmdbApi } from './cmdbApi';
import { HttpClientConfig, ScribbleHttpClient } from './httpClient';
import { createIntegrationsApi } from './integrationsApi';
import { createItsmApi } from './itsmApi';
import { createOperationsApi } from './operationsApi';
import { createWorkspaceApi } from './workspaceApi';

export * from './storage';
export * from './httpClient';
export * from './authApi';
export * from './itsmApi';
export * from './cmdbApi';
export * from './operationsApi';
export * from './integrationsApi';
export * from './aiApi';
export * from './workspaceApi';
export * from './billingApi';

/**
 * Creates a fully isolated SCRIBBLE-IT FastAPI /api/v1 client bundle with custom
 * TokenStorageAdapter (e.g. OS Keychain / Keystore / SecureStore) and BaseUrlProvider.
 */
export function createScribbleApiClient(config: HttpClientConfig = {}) {
  const http = new ScribbleHttpClient(config);
  return {
    http,
    auth: createAuthApi(http),
    itsm: createItsmApi(http),
    cmdb: createCmdbApi(http),
    operations: createOperationsApi(http),
    integrations: createIntegrationsApi(http),
    ai: createAiApi(http),
    workspace: createWorkspaceApi(http),
    billing: createBillingApi(http),
  };
}

export type ScribbleApiClient = ReturnType<typeof createScribbleApiClient>;
