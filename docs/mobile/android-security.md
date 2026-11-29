# SCRIBBLE-IT for Android — Security Model

**Application ID:** `in.njuretech.scribbleit`  
**Organization:** Njure Tech (formally Njure Group)

---

## 1. Credential & Token Persistence

- JWT access tokens, rotating refresh tokens, active `organization_id`, and verified server URLs are stored using `expo-secure-store` backed by **Android Keystore** cryptographic hardware isolation.
- `app.config.ts` explicitly sets `configureAndroidBackup: false` on `expo-secure-store` so authentication secrets are excluded from cloud Auto Backup snapshots.
- On sign out or refresh token reuse / `401` expiry, `SecureStoreTokenStorageAdapter.clearTokens()` erases stored secrets immediately and redirects back to `/(auth)/login`.

## 2. Transport Security & Server URL Validation

- `validateServerUrl()` strictly requires `https://` for all remote hostnames.
- Plaintext `http://` is permitted solely for `localhost`, `127.0.0.1`, `[::1]`, and Android emulator loopback hosts (`10.0.2.2`, `10.0.3.2`).
- URLs embedding `user:pass@` credentials or unsafe protocols (`javascript:`, `file:`) are rejected prior to network dispatch.

## 3. RBAC, Multi-Tenancy & Human Governance Boundaries

- Effective permissions hydrate strictly from `GET /api/v1/auth/me` using `@scribble-it/rbac` (`evaluateEffectivePermissions`).
- Hidden or restricted tabs (`CMDB`, `Audit Logs`) cannot bypass FastAPI server authorization or PostgreSQL Row-Level Security (RLS).
- AI Triage suggestions inside incident details are strictly advisory (`requiresHumanApproval: true`) — Android operators explicitly review and resolve incidents, approve service requests, or cast CAB votes manually.

## 4. Minimal Device Permissions

`app.config.ts` requests only:
- `INTERNET`
- `ACCESS_NETWORK_STATE`

Contacts, microphone recording, and precise GPS location remain explicitly blocked.
