import { useCallback, useState } from 'react';
import {
  Asset,
  AuditLogEntry,
  ChangeRequest,
  CmdbRelation,
  Incident,
  InventoryItem,
  KnowledgeArticle,
  Problem,
  ServiceRequest,
  SoftwareLicense,
  TenantSubscription,
  TicketWorkflowRule,
} from '../types/itsm';
import type { BackendOrganizationDto, IamMemberDto, IamRoleDto, PaginatedDto } from '@scribble-it/types';
import {
  authApi,
  BackendMeResponse,
  billingApi,
  cmdbApi,
  getAccessToken,
  isBackendApiConfigured,
  itsmApi,
  mapAssetDto,
  mapAuditLogDto,
  mapChangeDto,
  mapCmdbRelationDto,
  mapIncidentDto,
  mapInventoryItemDto,
  mapKnowledgeDto,
  mapProblemDto,
  mapServiceRequestDto,
  mapSoftwareLicenseDto,
  mapSubscriptionDto,
  mapTicketRuleDto,
  operationsApi,
} from '../services/api';
import { importBrowserTicketRules } from '../lib/browserRecordImport';

/** Every page of a list, so a record never disappears because there are more than fit on one page. */
async function listAll<T>(
  list: (params: { page: number; page_size: number }) => Promise<PaginatedDto<T>>,
): Promise<T[]> {
  const first = await list({ page: 1, page_size: 100 });
  const items = [...first.items];
  for (let page = 2; page <= (first.meta?.total_pages ?? 1); page += 1) {
    items.push(...(await list({ page, page_size: 100 })).items);
  }
  // Something added meanwhile moves a record to the next page, where it comes up again.
  return [...new Map(items.map(item => [(item as { id: string }).id, item])).values()];
}

export interface HydratedBackendSnapshot {
  me: BackendMeResponse;
  incidents: Incident[];
  requests: ServiceRequest[];
  problems: Problem[];
  changes: ChangeRequest[];
  assets: Asset[];
  cmdbRelations: CmdbRelation[];
  inventory: InventoryItem[];
  softwareLicenses: SoftwareLicense[];
  kbArticles: KnowledgeArticle[];
  auditLogs: AuditLogEntry[];
  ticketRules: TicketWorkflowRule[];
  subscriptions: TenantSubscription[];
  organizations: BackendOrganizationDto[];
  members: IamMemberDto[];
  roles: IamRoleDto[];
  /** True when at least one list could not be loaded, so an empty list may not really be empty. */
  incomplete: boolean;
}

export type BackendSyncState = 'idle' | 'unconfigured' | 'loading' | 'connected' | 'error';

/**
 * Domain hydration hook that loads core ITSM, CMDB, Knowledge, and Audit datasets
 * from FastAPI `/api/v1/*` whenever a backend JWT session is active, respecting
 * the user's backend-calculated effective permissions.
 */
export function useBackendSyncBridge() {
  const [backendStatus, setBackendStatus] = useState<BackendSyncState>(() =>
    isBackendApiConfigured() ? 'idle' : 'unconfigured'
  );
  const [backendError, setBackendError] = useState<string | null>(null);
  const [lastBackendSyncAt, setLastBackendSyncAt] = useState<string | null>(null);

  const hydrateFromBackend = useCallback(async (): Promise<HydratedBackendSnapshot | null> => {
    if (!isBackendApiConfigured() || !getAccessToken()) {
      return null;
    }

    setBackendStatus('loading');
    setBackendError(null);
    try {
      const me = await authApi.me();
      const perms = new Set(me.permissions || []);
      const canInc = me.is_super_admin || perms.has('incidents:read');
      const canReq = me.is_super_admin || perms.has('incidents:read') || perms.has('requests:approve') || me.portal_type === 'end_user';
      const canCab = me.is_super_admin || perms.has('incidents:read') || perms.has('changes:cab_vote');
      const canAst = me.is_super_admin || perms.has('assets:read');
      const canAstWrite = me.is_super_admin || perms.has('assets:write');
      const canAudit = me.is_super_admin || me.is_iam_portal || perms.has('audit:read') || perms.has('iam:manage');

      let incomplete = false;
      const missing = <T,>(fallback: T) => (): T => {
        incomplete = true;
        return fallback;
      };

      const [
        incRes,
        reqRes,
        prbRes,
        chgRes,
        astRes,
        relRes,
        invRes,
        swRes,
        kbRes,
        auditRes,
        organizations,
        members,
        roles,
        ruleRes,
        subRes,
      ] = await Promise.all([
        canInc ? listAll(itsmApi.listIncidents).catch(missing([])) : Promise.resolve([]),
        canReq ? listAll(itsmApi.listRequests).catch(missing([])) : Promise.resolve([]),
        canInc && me.portal_type !== 'end_user'
          ? listAll(itsmApi.listProblems).catch(missing([]))
          : Promise.resolve([]),
        canCab && me.portal_type !== 'end_user'
          ? listAll(itsmApi.listChanges).catch(missing([]))
          : Promise.resolve([]),
        canAst ? listAll(cmdbApi.listAssets).catch(missing([])) : Promise.resolve([]),
        canAst && me.portal_type !== 'end_user'
          ? cmdbApi.listCmdbRelations().catch(missing([]))
          : Promise.resolve([]),
        canAstWrite ? cmdbApi.listInventory().catch(missing([])) : Promise.resolve([]),
        canAst && me.portal_type !== 'end_user'
          ? cmdbApi.listSoftwareLicenses().catch(missing([]))
          : Promise.resolve([]),
        operationsApi.listKnowledge().catch(missing([])),
        canAudit ? operationsApi.listAuditLogs(100).catch(missing([])) : Promise.resolve([]),
        authApi.listOrganizations().catch(missing([])),
        me.is_super_admin || perms.has('iam:manage')
          ? operationsApi.listIamMembers().catch(missing([]))
          : Promise.resolve([]),
        me.is_super_admin || perms.has('iam:manage')
          ? operationsApi.listIamRoles().catch(missing([]))
          : Promise.resolve([]),
        perms.has('workflows:manage')
          ? importBrowserTicketRules(me.organization_id, operationsApi.createTicketRule)
              .then(operationsApi.listTicketRules)
              .catch(missing([]))
          : Promise.resolve([]),
        me.is_super_admin
          ? billingApi.listTenantSubscriptions().catch(missing([]))
          : perms.has('billing:read')
            ? billingApi.getSubscription().then(res => [res.subscription]).catch(missing([]))
            : Promise.resolve([]),
      ]);

      setBackendStatus('connected');
      setLastBackendSyncAt(new Date().toISOString());

      return {
        me,
        incidents: incRes.map(mapIncidentDto),
        requests: reqRes.map(mapServiceRequestDto),
        problems: prbRes.map(mapProblemDto),
        changes: chgRes.map(mapChangeDto),
        assets: astRes.map(mapAssetDto),
        cmdbRelations: relRes.map(mapCmdbRelationDto),
        inventory: invRes.map(mapInventoryItemDto),
        softwareLicenses: swRes.map(mapSoftwareLicenseDto),
        kbArticles: kbRes.map(mapKnowledgeDto),
        auditLogs: auditRes.map(mapAuditLogDto),
        ticketRules: ruleRes.map(mapTicketRuleDto),
        subscriptions: subRes.map(mapSubscriptionDto),
        organizations,
        members,
        roles,
        incomplete,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to connect to FastAPI backend';
      setBackendStatus('error');
      setBackendError(msg);
      return null;
    }
  }, []);

  return {
    backendStatus,
    backendError,
    lastBackendSyncAt,
    isBackendMode: isBackendApiConfigured(),
    hydrateFromBackend,
  };
}
