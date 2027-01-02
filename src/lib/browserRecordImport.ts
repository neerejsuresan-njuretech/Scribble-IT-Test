/**
 * The first server version kept these records in the browser. This moves what it finds there to the
 * server once, for the collections that this person may change, and then clears it from the browser.
 */
import type { TelephonyProviderConfig, TicketWorkflowRule } from '../types/itsm';
import { isPersonalPhoneField, recordId } from './serverMode';
import type { WorkspaceRow, WorkspaceSync } from './workspaceSync';

const PREFIX = 'SCRIBBLE_ITSM_SERVER_V1_';

/** Where each list was kept → its collection on the server. */
export const BROWSER_KEYS: Record<string, string> = {
  TASKS: 'tasks',
  PROJECTS: 'projects',
  CALENDAR: 'calendar',
  WAR_ROOMS: 'war-rooms',
  CHECKS: 'morning-checks',
  STATUS: 'status-components',
  WIKI: 'wiki',
  LMS: 'courses',
  CALLS: 'calls',
  PROCESS_MAPS: 'process-maps',
  CUSTOM_FORMS: 'custom-forms',
  WORKFLOWS: 'workflows',
  CONTRACTS: 'contracts',
  DOMAINS: 'domains',
  INVOICES: 'invoices',
};

function readJson<T>(storage: Storage, key: string): T | null {
  try {
    return JSON.parse(storage.getItem(key) || 'null') as T | null;
  } catch {
    return null;
  }
}

/** Ticket routing rules have their own place on the server, because it applies them to new tickets. */
export async function importBrowserTicketRules(
  organizationId: string,
  create: (rule: TicketWorkflowRule) => Promise<unknown>,
  storage: Storage = localStorage,
): Promise<void> {
  const key = `${PREFIX}TICKET_WORKFLOWS`;
  let rules = readJson<TicketWorkflowRule[]>(storage, key) || [];
  for (const rule of rules.filter(r => r.tenantId === organizationId)) {
    await create(rule);
    rules = rules.filter(r => r !== rule);
    storage.setItem(key, JSON.stringify(rules));
  }
  if (rules.length === 0) storage.removeItem(key);
}

/** Ids that recordId() makes. Seeing one again means that an earlier move was cut short. */
const SHARED_ID = /-[A-Z2-9]{10}$/;

export async function importBrowserRecords(
  sync: Pick<WorkspaceSync, 'canWrite' | 'add' | 'flush'>,
  organizationId: string,
  storage: Storage = localStorage,
): Promise<number> {
  const found: { key: string; collection: string; mine: WorkspaceRow[]; others: WorkspaceRow[] }[] = [];
  for (const [suffix, collection] of Object.entries(BROWSER_KEYS)) {
    const key = PREFIX + suffix;
    const saved = storage.getItem(key);
    if (!saved || !sync.canWrite(collection)) continue;
    try {
      const rows = (JSON.parse(saved) as WorkspaceRow[]).filter(row => row && typeof row.id === 'string');
      found.push({
        key,
        collection,
        mine: rows.filter(row => row.tenantId === organizationId),
        others: rows.filter(row => row.tenantId !== organizationId),
      });
    } catch {
      // Not a list this page wrote, so leave it alone.
    }
  }

  // Those ids were short random numbers that two browsers can share, so each record gets a new one,
  // also where another record points at it.
  const newIds = new Map<string, string>();
  for (const { mine } of found) {
    for (const { id } of mine) {
      if (!SHARED_ID.test(id)) newIds.set(id, recordId(id.split('-')[0] || 'REC', id));
    }
  }
  let count = 0;
  for (const { key, collection, mine, others } of found) {
    const rows = mine.map(
      row => JSON.parse(JSON.stringify(row), (_, value) => newIds.get(value as string) ?? value) as WorkspaceRow,
    );
    storage.setItem(key, JSON.stringify([...rows, ...others]));
    if (rows.length > 0) sync.add(collection, rows);
    count += rows.length;
  }

  const phoneKey = `${PREFIX}TELEPHONY_CONFIGS`;
  const phone = readJson<Record<string, TelephonyProviderConfig>>(storage, phoneKey)?.[organizationId];
  if (phone) {
    const fields = Object.entries(phone);
    const pick = (own: boolean) => Object.fromEntries(fields.filter(([key]) => isPersonalPhoneField(key) === own));
    sync.add('personal', [{ id: 'telephony', tenantId: organizationId, value: pick(true) } as WorkspaceRow]);
    if (sync.canWrite('telephony-settings')) {
      sync.add('telephony-settings', [{ ...pick(false), id: 'provider', tenantId: organizationId }]);
    }
    count += 1;
  }

  // Cleared only once the server has them. Until then the next visit tries again with the same ids.
  if (count > 0 && !(await sync.flush(30_000))) return count;
  storage.removeItem(phoneKey);
  for (const { key, others } of found) {
    if (others.length > 0) storage.setItem(key, JSON.stringify(others));
    else storage.removeItem(key);
  }
  return count;
}
