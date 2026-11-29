import type { ScribbleApiClient } from '@scribble-it/api-client';
import type { IncidentCategory, IncidentPriority } from '@scribble-it/types';

export interface OfflineKeyValueBackend {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

const CACHE_KEY_PREFIX = 'scribble_it.android.cache.v1.';
const OUTBOX_KEY_PREFIX = 'scribble_it.android.outbox.v1.';
const CACHE_INDEX_KEY = 'scribble_it.android.cache_index.v1';

export type OfflineMutation =
  | {
      id: string;
      organizationId: string;
      kind: 'create_incident';
      createdAt: string;
      lastError?: string;
      payload: {
        title: string;
        description: string;
        priority: IncidentPriority;
        category: IncidentCategory;
      };
    }
  | {
      id: string;
      organizationId: string;
      kind: 'add_incident_note';
      createdAt: string;
      lastError?: string;
      payload: {
        incidentId: string;
        note: string;
      };
    }
  | {
      id: string;
      organizationId: string;
      kind: 'create_request';
      createdAt: string;
      lastError?: string;
      payload: {
        catalog_item_name: string;
        description: string;
        department: string;
        delivery_estimate_days: number;
      };
    };

export type NewOfflineMutationInput =
  | {
      organizationId: string;
      kind: 'create_incident';
      payload: {
        title: string;
        description: string;
        priority: IncidentPriority;
        category: IncidentCategory;
      };
    }
  | {
      organizationId: string;
      kind: 'add_incident_note';
      payload: {
        incidentId: string;
        note: string;
      };
    }
  | {
      organizationId: string;
      kind: 'create_request';
      payload: {
        catalog_item_name: string;
        description: string;
        department: string;
        delivery_estimate_days: number;
      };
    };

export async function createAsyncStorageBackend(): Promise<OfflineKeyValueBackend> {
  try {
    const mod = await import('@react-native-async-storage/async-storage');
    const store = mod.default;
    return {
      getItem: key => store.getItem(key),
      setItem: (key, value) => store.setItem(key, value),
      removeItem: key => store.removeItem(key),
    };
  } catch {
    const memory = new Map<string, string>();
    return {
      async getItem(key) {
        return memory.get(key) ?? null;
      },
      async setItem(key, value) {
        memory.set(key, value);
      },
      async removeItem(key) {
        memory.delete(key);
      },
    };
  }
}

function sanitizeKeySegment(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || 'default';
}

export class OfflineSyncStore {
  private readonly backend: OfflineKeyValueBackend;

  constructor(backend: OfflineKeyValueBackend) {
    this.backend = backend;
  }

  private async registerTrackedKey(key: string): Promise<void> {
    try {
      const raw = await this.backend.getItem(CACHE_INDEX_KEY);
      const list = raw ? (JSON.parse(raw) as string[]) : [];
      if (!list.includes(key)) {
        list.push(key);
        await this.backend.setItem(CACHE_INDEX_KEY, JSON.stringify(list));
      }
    } catch {
      // Ignore index write failure
    }
  }

  async saveOrgCache<T>(organizationId: string, scopeKey: string, data: T): Promise<void> {
    const fullKey = `${CACHE_KEY_PREFIX}${sanitizeKeySegment(organizationId)}.${sanitizeKeySegment(scopeKey)}`;
    const wrapped = JSON.stringify({
      savedAt: new Date().toISOString(),
      data,
    });
    await this.backend.setItem(fullKey, wrapped);
    await this.registerTrackedKey(fullKey);
  }

  async loadOrgCache<T>(
    organizationId: string,
    scopeKey: string
  ): Promise<{ savedAt: string; data: T } | null> {
    try {
      const fullKey = `${CACHE_KEY_PREFIX}${sanitizeKeySegment(organizationId)}.${sanitizeKeySegment(scopeKey)}`;
      const raw = await this.backend.getItem(fullKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { savedAt?: string; data?: T };
      if (!parsed || parsed.data === undefined || !parsed.savedAt) return null;
      return { savedAt: parsed.savedAt, data: parsed.data };
    } catch {
      return null;
    }
  }

  private outboxKey(organizationId: string): string {
    return `${OUTBOX_KEY_PREFIX}${sanitizeKeySegment(organizationId)}`;
  }

  async listMutations(organizationId: string): Promise<OfflineMutation[]> {
    try {
      const raw = await this.backend.getItem(this.outboxKey(organizationId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as OfflineMutation[]) : [];
    } catch {
      return [];
    }
  }

  async enqueueMutation(input: NewOfflineMutationInput): Promise<OfflineMutation> {
    const key = this.outboxKey(input.organizationId);
    const existing = await this.listMutations(input.organizationId);
    const created: OfflineMutation = {
      ...input,
      id: `mut_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: new Date().toISOString(),
    };
    const next = [...existing, created];
    await this.backend.setItem(key, JSON.stringify(next));
    await this.registerTrackedKey(key);
    return created;
  }

  async flushMutations(
    organizationId: string,
    client: ScribbleApiClient
  ): Promise<{ synced: number; failed: number; remaining: OfflineMutation[] }> {
    const existing = await this.listMutations(organizationId);
    if (existing.length === 0) {
      return { synced: 0, failed: 0, remaining: [] };
    }

    const remaining: OfflineMutation[] = [];
    let synced = 0;
    let failed = 0;

    for (const mut of existing) {
      try {
        if (mut.kind === 'create_incident') {
          await client.itsm.createIncident({
            title: mut.payload.title,
            description: mut.payload.description,
            priority: mut.payload.priority,
            category: mut.payload.category,
            source_channel: 'portal',
          });
        } else if (mut.kind === 'add_incident_note') {
          await client.itsm.addIncidentActivity(mut.payload.incidentId, {
            activity_type: 'work_note',
            action: 'work_note_added',
            note: mut.payload.note,
          });
        } else if (mut.kind === 'create_request') {
          await client.itsm.createRequest({
            catalog_item_name: mut.payload.catalog_item_name,
            description: mut.payload.description,
            department: mut.payload.department,
            delivery_estimate_days: mut.payload.delivery_estimate_days,
          });
        }
        synced += 1;
      } catch (err) {
        failed += 1;
        remaining.push({
          ...mut,
          lastError: err instanceof Error ? err.message : 'Sync failed',
        });
      }
    }

    const key = this.outboxKey(organizationId);
    if (remaining.length === 0) {
      await this.backend.removeItem(key);
    } else {
      await this.backend.setItem(key, JSON.stringify(remaining));
    }

    return { synced, failed, remaining };
  }

  async clearAll(): Promise<void> {
    try {
      const raw = await this.backend.getItem(CACHE_INDEX_KEY);
      const keys = raw ? (JSON.parse(raw) as string[]) : [];
      await Promise.all(keys.map(k => this.backend.removeItem(k)));
      await this.backend.removeItem(CACHE_INDEX_KEY);
    } catch {
      // Ignore cleanup errors
    }
  }
}
