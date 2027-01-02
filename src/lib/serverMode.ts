/**
 * Server mode: the web app is served together with its own FastAPI + PostgreSQL backend.
 * Sign-in, tickets and the other records listed in SERVER_BACKED_KEYS live in that database.
 * Without VITE_USE_BACKEND_API=true the app stays the browser-only edition and nothing here applies.
 */
import {
  ApiError,
  setBaseUrlProvider,
  setTokenStorageAdapter,
  type AuthTokenSnapshot,
  type TokenStorageAdapter,
  type TokenUpdateParams,
} from '@scribble-it/api-client';
import type { BackendOrganizationDto, IamMemberDto, IamRoleDto } from '@scribble-it/types';
import type { AuthAccount, AuthPortalType, IamPermissionScope, IamPolicy, Tenant } from '../types/itsm';
import { DEFAULT_BLANK_TENANT, createAllEnabledModules, getDefaultTenantBranding } from '../data/freeitsmSeedData';

export const SERVER_MODE =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_USE_BACKEND_API === 'true';

/** Collections loaded from the server at sign-in. Kept in sessionStorage so they never outlive the tab. */
const SERVER_BACKED_KEYS = new Set([
  'AUTH_SESSION', 'AUTH_ACCOUNTS', 'IAM_POLICIES', 'TENANTS', 'ACTIVE_TENANT',
  'INCIDENTS', 'REQUESTS', 'PROBLEMS', 'CHANGES', 'ASSETS', 'CMDB_REL',
  'INVENTORY', 'SOFTWARE', 'KB', 'AUDIT',
]);

/** Lists that the workspace sync keeps on the server. This page never stores them in the browser. */
const WORKSPACE_KEYS = new Set([
  'CALLS', 'INVOICES', 'TASKS', 'PROJECTS', 'CONTRACTS', 'DOMAINS', 'STATUS', 'CHECKS', 'CALENDAR', 'WAR_ROOMS',
  'LMS', 'WIKI', 'PROCESS_MAPS', 'CUSTOM_FORMS', 'WORKFLOWS', 'TICKET_WORKFLOWS', 'TELEPHONY_CONFIGS',
]);

export const isKeptByWorkspaceSync = (suffix: string): boolean => SERVER_MODE && WORKSPACE_KEYS.has(suffix);

const PERSONAL_PHONE_FIELDS = new Set([
  'sipExtension', 'personalMobileEnabled', 'personalMobileNumber', 'personalMobileCountryCode',
  'personalMobileBridgeMode', 'forwardToDeskNumber',
]);

/** Phone settings that belong to one person. The others are the company's. */
export const isPersonalPhoneField = (field: string): boolean => PERSONAL_PHONE_FIELDS.has(field);

/** The id of a new record. On a shared server two people can add one at the same moment, so it can't be a short random number. */
export function recordId(prefix: string, browserId: string): string {
  if (!SERVER_MODE) return browserId;
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return `${prefix}-${Array.from(crypto.getRandomValues(new Uint8Array(10)), byte => letters[byte % 32]).join('')}`;
}

export function storageFor(suffix: string): Storage {
  return SERVER_MODE && SERVER_BACKED_KEYS.has(suffix) ? sessionStorage : localStorage;
}

const TOKEN_KEY = 'SCRIBBLE_SERVER_TOKENS';
const NO_TOKENS: AuthTokenSnapshot = { accessToken: null, refreshToken: null, organizationId: null };

/** Keeps the sign-in through a page reload, and drops it when the tab is closed. */
export class SessionTokenStorageAdapter implements TokenStorageAdapter {
  private read(): AuthTokenSnapshot {
    try {
      return { ...NO_TOKENS, ...JSON.parse(sessionStorage.getItem(TOKEN_KEY) || '{}') };
    } catch {
      return NO_TOKENS;
    }
  }
  getAccessToken() { return this.read().accessToken; }
  getRefreshToken() { return this.read().refreshToken; }
  getOrganizationId() { return this.read().organizationId; }
  setTokens(params: TokenUpdateParams) {
    const current = this.read();
    sessionStorage.setItem(TOKEN_KEY, JSON.stringify({
      accessToken: params.accessToken,
      refreshToken: params.refreshToken !== undefined ? params.refreshToken : current.refreshToken,
      organizationId: params.organizationId !== undefined ? params.organizationId : current.organizationId,
    }));
  }
  clearTokens() { sessionStorage.removeItem(TOKEN_KEY); }
}

/** Replaces every list in the demo bundle with an empty one and the demo companies with a neutral placeholder. */
export function emptySeedBundle<T extends { tenants: Tenant[] }>(bundle: T): T {
  const empty = Object.fromEntries(
    Object.entries(bundle).map(([key, value]) => [key, Array.isArray(value) ? [] : {}]),
  ) as unknown as T;
  return { ...empty, tenants: [{ ...DEFAULT_BLANK_TENANT, name: 'ScribbleIT', portalBranding: getDefaultTenantBranding('ScribbleIT') }] };
}

export function mapOrganizationToTenant(org: BackendOrganizationDto): Tenant {
  const o = org as unknown as Record<string, unknown>;
  const obj = (key: string) => (o[key] && typeof o[key] === 'object' ? (o[key] as Record<string, unknown>) : {});
  const text = (key: string, fallback: string) => (typeof o[key] === 'string' && o[key] ? (o[key] as string) : fallback);
  const branding = getDefaultTenantBranding(org.name);
  const savedBranding = obj('portal_branding') as Partial<NonNullable<Tenant['portalBranding']>> & { companyLogoDataUrl?: string };
  return {
    ...DEFAULT_BLANK_TENANT,
    id: org.id,
    name: org.name,
    slug: org.slug,
    companyCode: text('company_code', org.slug.toUpperCase()),
    domain: text('domain', DEFAULT_BLANK_TENANT.domain),
    plan: text('plan', 'Enterprise') as Tenant['plan'],
    region: text('region', DEFAULT_BLANK_TENANT.region),
    timezone: text('timezone', 'UTC'),
    currency: text('currency', 'USD') as Tenant['currency'],
    primaryContactEmail: text('primary_contact_email', ''),
    status: text('status', 'active') as Tenant['status'],
    slaTargets: { ...DEFAULT_BLANK_TENANT.slaTargets, ...obj('sla_targets') },
    enabledModules: { ...createAllEnabledModules(), ...obj('enabled_modules') },
    preferenceTemplate: { ...DEFAULT_BLANK_TENANT.preferenceTemplate, ...obj('preference_template') },
    companyLogoDataUrl: savedBranding.companyLogoDataUrl || '',
    portalBranding: {
      employees: { ...branding.employees, ...savedBranding.employees },
      enduser: { ...branding.enduser, ...savedBranding.enduser },
      iam: { ...branding.iam, ...savedBranding.iam },
    },
    createdAt: text('created_at', new Date().toISOString()),
  };
}

/** The server calls a policy a role. Its slug in capitals is the policy id the pages use. */
export const policyIdToRoleSlug = (policyId: string) => policyId.toLowerCase();

export function mapRoleToPolicy(role: IamRoleDto, tenantId: string): IamPolicy {
  return {
    id: role.slug.toUpperCase(),
    tenantId,
    name: role.name,
    description: role.description,
    permissions: role.permissions as IamPermissionScope[],
    mfaRequired: role.mfa_required,
    ssoOnly: role.sso_only,
    createdAt: '',
  };
}

export function mapMemberToAccount(member: IamMemberDto): AuthAccount {
  const portalType = member.portal_type as AuthPortalType;
  return {
    id: member.user_id,
    portalType,
    role: portalType === 'super_admin' ? 'admin' : portalType === 'end_user' ? 'customer' : 'technician',
    name: member.full_name,
    email: member.email,
    password: '',
    department: '',
    tenantId: member.organization_id,
    policyIds: member.roles.map(slug => slug.toUpperCase()),
    status: member.membership_status === 'active' && member.user_status === 'active' ? 'active' : 'suspended',
    mfaEnabled: member.mfa_required,
    createdAt: member.created_at,
  };
}

if (SERVER_MODE) {
  // Same-origin by default, so one build works under whatever address the server is reached at.
  const g = globalThis as unknown as { __SCRIBBLE_ENV__?: Record<string, string | undefined> };
  g.__SCRIBBLE_ENV__ = { ...g.__SCRIBBLE_ENV__, VITE_USE_BACKEND_API: 'true' };
  const explicitBase = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL;
  setBaseUrlProvider(() => explicitBase || window.location.origin);
  setTokenStorageAdapter(new SessionTokenStorageAdapter());
}

/** The server's reason in words, with the fields it did not accept. */
export function describeError(err: unknown): string {
  if (err instanceof ApiError && Array.isArray(err.details) && err.details.length > 0) {
    return (err.details as { field?: string; message?: string }[])
      .map(d => `${(d.field || '').replace(/^body\.?/, '').replace(/_/g, ' ')}: ${d.message || 'not accepted'}`)
      .join('. ');
  }
  return err instanceof Error ? err.message : 'The server could not be reached.';
}
