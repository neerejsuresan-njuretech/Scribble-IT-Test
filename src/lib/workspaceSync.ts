/**
 * Keeps the workspace records (tasks, projects, wiki pages, war rooms, ...) the same here and on the server.
 *
 * The pages change React state as they always did. After each change the engine compares the rows with
 * what the server last said and sends the difference, so no page can forget to save. Every record has a
 * version: when someone else saved first, both changes are merged and sent again.
 */
import { ApiError, type WorkspaceApi, type WorkspaceFeedDto, type WorkspaceRecordDto } from '@scribble-it/api-client';

export interface WorkspaceRow {
  id: string;
  tenantId: string;
}
type Data = Record<string, unknown>;
type Rows = WorkspaceRow[];

interface Known {
  version: number;
  data: Data;
}

interface Problem {
  title: string;
  description: string;
}

export interface WorkspaceSyncOptions {
  api: Pick<WorkspaceApi, 'list' | 'put' | 'remove'>;
  onProblem: (problem: Problem) => void;
  describe: (err: unknown) => string;
  saveDelayMs?: number;
  retryDelayMs?: number;
}

const COUNTERS = new Set(['timeLoggedMins', 'executionCount', 'submissionsCount', 'budgetSpent']);

const isObject = (value: unknown): value is Data =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Equal as JSON: key order and undefined fields don't matter. */
export function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => sameJson(item, b[i]));
  }
  if (isObject(a) && isObject(b)) {
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(key => sameJson(a[key], b[key]));
  }
  return false;
}

const idOf = (item: unknown): string | null =>
  isObject(item) && typeof item.id === 'string' ? item.id : null;

/** Puts a local and a remote change to the same record together. Where both changed one value, the local one wins. */
export function mergeChanges(base: unknown, local: unknown, remote: unknown, key = ''): unknown {
  if (sameJson(local, remote) || sameJson(local, base)) return remote;
  if (sameJson(remote, base)) return local;

  if (isObject(local) && isObject(remote)) {
    const from = isObject(base) ? base : {};
    const merged: Data = {};
    for (const name of new Set([...Object.keys(remote), ...Object.keys(local)])) {
      const value = mergeChanges(from[name], local[name], remote[name], name);
      if (value !== undefined) merged[name] = value;
    }
    return merged;
  }

  if (Array.isArray(local) && Array.isArray(remote)) {
    const from = Array.isArray(base) ? base : [];
    if ([...local, ...remote].every(item => idOf(item) !== null)) {
      const find = (list: unknown[], id: string | null) => list.find(item => idOf(item) === id);
      const kept = remote.flatMap(item => {
        const id = idOf(item);
        const mine = find(local, id);
        if (mine !== undefined) return [mergeChanges(find(from, id), mine, item)];
        return find(from, id) === undefined ? [item] : []; // new over there, or deleted here
      });
      const added = local.filter(item => !find(remote, idOf(item)) && !find(from, idOf(item)));
      return [...kept, ...added];
    }
    const grew = (list: unknown[]) => sameJson(list.slice(0, from.length), from);
    if (grew(local) && grew(remote)) return [...remote, ...local.slice(from.length)];
    return local;
  }

  if (COUNTERS.has(key) && typeof local === 'number' && typeof remote === 'number') {
    return remote + local - (typeof base === 'number' ? base : 0);
  }
  return local;
}

/** What a row stores: everything but its id and organization, which the server keeps itself. */
const dataOf = (row: WorkspaceRow): Data => {
  const { id: _id, tenantId: _tenantId, ...data } = JSON.parse(JSON.stringify(row)) as Data;
  return data;
};

/** Will not get better by trying again. */
const isRefusal = (err: unknown) => err instanceof ApiError && [400, 403, 404, 413, 422].includes(err.status);

export class WorkspaceSync {
  private known = new Map<string, Known>();
  private rows = new Map<string, Rows>();
  private setters = new Map<string, (update: (rows: Rows) => Rows) => void>();
  /** Rows that were equal to the server's when last looked at, so big lists are compared once. */
  private settled = new WeakSet<WorkspaceRow>();
  private busy = new Set<string>();
  private removals = new Map<string, { collection: string; id: string }>();
  private access: WorkspaceFeedDto['access'] = {};
  /** The organization whose records are wanted, and the same one once they are loaded. */
  private wantedId: string | null = null;
  private organizationId: string | null = null;
  private since: string | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private warnedOffline = false;
  private generation = 0;

  constructor(private readonly options: WorkspaceSyncOptions) {}

  /** Connects a list of the page state. Call once per collection. */
  bind(collection: string, set: (update: (rows: Rows) => Rows) => void): void {
    this.setters.set(collection, set);
  }

  /** Call with the current rows whenever they change. */
  observe(collection: string, rows: Rows): void {
    this.rows.set(collection, rows);
    if (this.organizationId) this.schedule();
  }

  canWrite(collection: string): boolean {
    return this.access[collection]?.write ?? false;
  }

  /** Forgets everything, for example before another organization is opened. Nothing is deleted on the server. */
  reset(): void {
    this.generation += 1;
    clearTimeout(this.timer);
    this.known.clear();
    this.busy.clear();
    this.removals.clear();
    this.settled = new WeakSet();
    this.access = {};
    this.wantedId = null;
    this.organizationId = null;
    this.since = undefined;
    for (const collection of this.setters.keys()) this.update(collection, () => []);
  }

  /** Changes the page state, and what push() compares right away, because React renders a little later. */
  private update(collection: string, change: (rows: Rows) => Rows): void {
    this.rows.set(collection, change(this.rows.get(collection) ?? []));
    this.setters.get(collection)?.(change);
  }

  /** Loads everything this person may see in the organization. Returns false when that failed: poll() tries again. */
  async start(organizationId: string): Promise<boolean> {
    if (this.wantedId !== organizationId) this.reset();
    this.wantedId = organizationId;
    const generation = this.generation;
    try {
      const { records, feed } = await this.fetchAll({});
      if (generation !== this.generation) return true;
      this.access = feed.access;
      this.since = feed.server_time;
      this.organizationId = organizationId;
      const present = new Set(records.map(r => `${r.collection}/${r.id}`));
      const gone = [...this.known.keys()]
        .filter(key => !present.has(key) && !this.busy.has(key))
        .map(key => tombstone(key));
      this.take([...records, ...gone]);
      this.schedule(); // what was added here before the records were loaded
      return true;
    } catch {
      return false;
    }
  }

  /** Gets what other people and other devices changed since the last look. */
  async poll(): Promise<void> {
    if (!this.organizationId || !this.since) {
      if (this.wantedId) await this.start(this.wantedId);
      return;
    }
    const generation = this.generation;
    try {
      const { records, feed } = await this.fetchAll({ changed_since: this.since });
      if (generation !== this.generation) return;
      this.access = feed.access;
      // A record that is being saved right now is looked at again next time, once that answer is in.
      const ready = records.filter(r => !this.busy.has(`${r.collection}/${r.id}`));
      if (ready.length === records.length) this.since = feed.server_time;
      this.take(ready);
    } catch {
      // The next look gets it.
    }
  }

  private async fetchAll(params: { changed_since?: string }) {
    const feed = await this.options.api.list(params);
    const records = [...feed.records];
    for (let cursor = feed.next_cursor; cursor; ) {
      const page = await this.options.api.list({ ...params, cursor });
      records.push(...page.records);
      cursor = page.next_cursor;
    }
    return { records, feed };
  }

  /** Adds rows that are not on the page yet. They are saved like anything a page adds. */
  add(collection: string, added: Rows): void {
    this.update(collection, rows => [...added, ...rows]);
    this.schedule();
  }

  /** Deletes a record. The caller takes it out of the page state. */
  remove(collection: string, id: string): void {
    this.removals.set(`${collection}/${id}`, { collection, id });
    this.schedule();
  }

  /** True while something on this page is not on the server yet. */
  get pending(): boolean {
    if (this.wantedId && !this.organizationId) {
      return [...this.rows.values()].some(rows => rows.some(row => row.tenantId === this.wantedId));
    }
    return this.busy.size > 0 || this.removals.size > 0 || this.changedRows().length > 0;
  }

  /** Sends what is waiting, and waits for it, but not for ever. */
  async flush(timeoutMs = 5000): Promise<boolean> {
    const until = Date.now() + timeoutMs;
    while (this.pending && Date.now() < until) {
      this.push();
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    return !this.pending;
  }

  /** Takes over what the server says, merged with changes made here that it doesn't have yet. */
  private take(records: WorkspaceRecordDto[]): void {
    const organizationId = this.organizationId;
    if (!organizationId) return;
    const byCollection = new Map<string, { record: WorkspaceRecordDto; base: Known | undefined }[]>();
    for (const record of records) {
      const key = `${record.collection}/${record.id}`;
      const base = this.known.get(key);
      if (!this.setters.has(record.collection)) continue;
      if (record.deleted ? !base : this.removals.has(key) || (base && base.version >= record.version)) continue;
      const list = byCollection.get(record.collection) ?? [];
      byCollection.set(record.collection, [...list, { record, base }]);
      if (record.deleted) this.known.delete(key);
      else this.known.set(key, { version: record.version, data: record.data });
    }
    for (const [collection, changes] of byCollection) {
      const byId = new Map(changes.map(change => [change.record.id, change]));
      const toRow = (data: unknown, id: string) => ({ ...(data as Data), id, tenantId: organizationId });
      const newestFirst = changes
        .filter(({ record }) => !record.deleted)
        .sort((a, b) => b.record.created_at.localeCompare(a.record.created_at));
      this.update(collection, rows => {
        const here = new Set(rows.map(row => row.id));
        return [
          ...newestFirst.filter(({ record }) => !here.has(record.id)).map(({ record }) => toRow(record.data, record.id)),
          ...rows.flatMap(row => {
            const change = byId.get(row.id);
            if (!change || row.tenantId !== organizationId) return [row];
            if (change.record.deleted) return [];
            return [toRow(mergeChanges(change.base?.data, dataOf(row), change.record.data), row.id)];
          }),
        ];
      });
    }
  }

  private changedRows(writable = true): { collection: string; id: string; data: Data; known: Known | undefined }[] {
    const changed = [];
    for (const [collection, rows] of this.rows) {
      if (this.canWrite(collection) !== writable) continue;
      for (const row of rows) {
        const key = `${collection}/${row.id}`;
        if (row.tenantId !== this.organizationId || this.settled.has(row) || this.removals.has(key)) continue;
        const known = this.known.get(key);
        const data = dataOf(row);
        if (known && sameJson(known.data, data)) this.settled.add(row);
        else changed.push({ collection, id: row.id, data, known });
      }
    }
    return changed;
  }

  private schedule(delay = this.options.saveDelayMs ?? 300): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.push(), delay);
  }

  private push(): void {
    if (!this.organizationId) return;
    for (const { collection, id, known } of this.changedRows(false)) {
      this.undo(collection, id, known, new ApiError(403, "Your role can't change this. Ask an administrator for access."));
    }
    for (const { collection, id, data, known } of this.changedRows()) {
      const key = `${collection}/${id}`;
      if (!this.busy.has(key)) void this.save(key, collection, id, data, known);
    }
    for (const [key, { collection, id }] of this.removals) {
      if (this.busy.has(key)) continue;
      if (this.known.has(key)) void this.sendRemoval(key, collection, id);
      else this.removals.delete(key);
    }
  }

  private async save(key: string, collection: string, id: string, data: Data, known: Known | undefined): Promise<void> {
    const generation = this.generation;
    this.busy.add(key);
    let retryIn: number | undefined = 0;
    try {
      const saved = await this.options.api.put(collection, id, data, known?.version);
      if (generation !== this.generation) return;
      const now = this.known.get(key);
      if (!now || now.version <= saved.version) this.known.set(key, { version: saved.version, data });
      this.warnedOffline = false;
    } catch (err) {
      if (generation !== this.generation) return;
      const current = err instanceof ApiError && err.status === 409
        ? (err.details as { record?: WorkspaceRecordDto } | undefined)?.record
        : undefined;
      if (current) {
        this.take([current]);
      } else if (isRefusal(err)) {
        this.undo(collection, id, known, err);
      } else {
        retryIn = this.waitAndWarn(err);
      }
    } finally {
      if (generation === this.generation) {
        this.busy.delete(key);
        this.schedule(retryIn || undefined);
      }
    }
  }

  private async sendRemoval(key: string, collection: string, id: string): Promise<void> {
    const generation = this.generation;
    this.busy.add(key);
    let retryIn: number | undefined = 0;
    try {
      await this.options.api.remove(collection, id);
      if (generation !== this.generation) return;
      this.known.delete(key);
      this.removals.delete(key);
      this.warnedOffline = false;
    } catch (err) {
      if (generation !== this.generation) return;
      if (isRefusal(err)) {
        const known = this.known.get(key);
        this.removals.delete(key);
        this.known.delete(key);
        if (known) this.take([{ ...tombstone(key), deleted: false, version: known.version, data: known.data }]);
        this.options.onProblem({ title: 'This was not deleted', description: this.options.describe(err) });
      } else {
        retryIn = this.waitAndWarn(err);
      }
    } finally {
      if (generation === this.generation) {
        this.busy.delete(key);
        if (this.removals.size > 0) this.schedule(retryIn || undefined);
      }
    }
  }

  /** The server refused the change, so show what is really stored instead. */
  private undo(collection: string, id: string, known: Known | undefined, err: unknown): void {
    const gone = err instanceof ApiError && err.status === 404;
    if (gone) this.known.delete(`${collection}/${id}`);
    this.update(collection, rows =>
      rows.flatMap(row => {
        if (row.id !== id || row.tenantId !== this.organizationId) return [row];
        return known && !gone ? [{ ...known.data, id, tenantId: row.tenantId }] : [];
      }),
    );
    this.options.onProblem({ title: 'Your change was not saved', description: this.options.describe(err) });
  }

  private waitAndWarn(err: unknown): number {
    if (!this.warnedOffline) {
      this.warnedOffline = true;
      this.options.onProblem({
        title: 'Not saved yet',
        description: `${this.options.describe(err)} Keep this page open and it is saved as soon as the server answers.`,
      });
    }
    return this.options.retryDelayMs ?? 5000;
  }
}

function tombstone(key: string): WorkspaceRecordDto {
  const slash = key.indexOf('/');
  return {
    collection: key.slice(0, slash),
    id: key.slice(slash + 1),
    version: 0,
    data: {},
    deleted: true,
    created_at: '',
    updated_at: '',
  };
}
