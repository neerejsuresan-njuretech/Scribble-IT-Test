import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ApiError, type WorkspaceRecordDto } from '@scribble-it/api-client';
import { importBrowserRecords } from '../../src/lib/browserRecordImport';
import { mergeChanges, WorkspaceSync, type WorkspaceRow } from '../../src/lib/workspaceSync';

type Row = WorkspaceRow & Record<string, unknown>;
const ORG = 'org-1';
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/** The server's rules in a few lines: versions, conflicts, deletions and a feed of changes. */
class FakeServer {
  records = new Map<string, WorkspaceRecordDto>();
  clock = 0;
  puts = 0;
  fail: unknown = null;
  write = true;

  async list(params: { changed_since?: string; cursor?: string | null } = {}) {
    if (this.fail) throw this.fail;
    const since = Number(params.changed_since ?? -1);
    const records = [...this.records.values()].filter(r =>
      params.changed_since === undefined ? !r.deleted : Number(r.updated_at) > since,
    );
    return {
      records: structuredClone(records),
      next_cursor: null,
      server_time: String(this.clock),
      access: { tasks: { read: true, write: this.write } },
    };
  }

  async put(collection: string, id: string, data: Record<string, unknown>, base?: number) {
    await wait(1);
    if (this.fail) throw this.fail;
    this.puts += 1;
    const key = `${collection}/${id}`;
    const now = this.records.get(key);
    if (now?.deleted || (!now && base)) throw new ApiError(404, 'Gone');
    if (now && now.version !== base) throw new ApiError(409, 'Conflict', 'CONFLICT', { record: structuredClone(now) });
    const at = String((this.clock += 1)).padStart(6, '0');
    const saved = {
      collection, id, data: structuredClone(data), deleted: false,
      version: (now?.version ?? 0) + 1, created_at: now?.created_at ?? at, updated_at: at,
    };
    this.records.set(key, saved);
    return structuredClone(saved);
  }

  async remove(collection: string, id: string) {
    if (this.fail) throw this.fail;
    const record = this.records.get(`${collection}/${id}`);
    if (record) Object.assign(record, { deleted: true, data: {}, version: record.version + 1, updated_at: String((this.clock += 1)) });
  }
}

/** One open page: its state changes the way React's does, a moment after the setter was called. */
function openPage(server: FakeServer) {
  const problems: string[] = [];
  const sync = new WorkspaceSync({
    api: server, describe: err => (err as Error).message, onProblem: p => problems.push(p.title),
    saveDelayMs: 5, retryDelayMs: 20,
  });
  const page = {
    rows: [] as Row[],
    sync,
    problems,
    set(change: (rows: Row[]) => Row[]) {
      setTimeout(() => {
        page.rows = change(page.rows);
        sync.observe('tasks', page.rows);
      }, 2);
    },
    edit(id: string, change: Record<string, unknown>) {
      page.set(rows => rows.map(r => (r.id === id ? { ...r, ...change } : r)));
    },
    row: (id: string) => page.rows.find(r => r.id === id),
  };
  sync.bind('tasks', change => page.set(rows => change(rows) as Row[]));
  return page;
}
const task = (id: string, extra = {}): Row => ({ id, tenantId: ORG, title: id, ...extra });

test('a record is created, changed and there on a second device', async () => {
  const server = new FakeServer();
  const a = openPage(server);
  assert.equal(await a.sync.start(ORG), true);
  a.set(rows => [task('T-1', { done: false }), ...rows]);
  await wait(40);
  a.edit('T-1', { done: true });
  await wait(40);
  assert.equal(server.records.get('tasks/T-1')!.version, 2);
  assert.equal('tenantId' in server.records.get('tasks/T-1')!.data, false);

  const b = openPage(server);
  await b.sync.start(ORG);
  await wait(10);
  assert.deepEqual(b.rows, [task('T-1', { done: true })]);
  // Loading saves nothing.
  await wait(40);
  assert.equal(server.puts, 2);
  assert.equal(b.sync.pending, false);
});

test('two people changing one record at once both keep their change', async () => {
  const server = new FakeServer();
  const [a, b] = [openPage(server), openPage(server)];
  await a.sync.start(ORG);
  a.set(() => [task('T-1', { feed: [{ id: 'm1', text: 'hi' }], timeLoggedMins: 10, column: 'todo' })]);
  await wait(40);
  await b.sync.start(ORG);
  await wait(10);
  const say = (page: typeof a, id: string) =>
    page.set(rows => rows.map(r => ({ ...r, feed: [...(r.feed as object[]), { id, text: id }] })));
  say(a, 'from-a');
  say(b, 'from-b');
  a.edit('T-1', { timeLoggedMins: 15 });
  b.edit('T-1', { timeLoggedMins: 40, column: 'done' });
  await wait(120);
  await a.sync.poll();
  await b.sync.poll();
  await wait(60);
  const saved = server.records.get('tasks/T-1')!.data;
  assert.deepEqual((saved.feed as { id: string }[]).map(m => m.id).sort(), ['from-a', 'from-b', 'm1']);
  assert.equal(saved.timeLoggedMins, 45);
  assert.equal(saved.column, 'done');
  assert.deepEqual(a.row('T-1')!.feed, saved.feed);
  assert.deepEqual(b.row('T-1')!.feed, saved.feed);
  assert.deepEqual([...a.problems, ...b.problems], []);
});

test('a deletion reaches the other device and nothing else is ever deleted', async () => {
  const server = new FakeServer();
  const [a, b] = [openPage(server), openPage(server)];
  await a.sync.start(ORG);
  a.set(() => [task('T-1'), task('T-2')]);
  await wait(40);
  await b.sync.start(ORG);
  a.set(rows => rows.filter(r => r.id !== 'T-1'));
  a.sync.remove('tasks', 'T-1');
  await wait(40);
  await b.sync.poll();
  await wait(20);
  assert.deepEqual(b.rows.map(r => r.id), ['T-2']);

  // Signing out or opening another company empties the page, not the server.
  a.sync.reset();
  a.set(() => []);
  await wait(40);
  assert.equal(server.records.get('tasks/T-2')!.deleted, false);
  // Rows of another company are never sent to this one.
  await a.sync.start(ORG);
  a.set(rows => [{ ...task('X-1'), tenantId: 'org-2' }, ...rows]);
  await wait(40);
  assert.equal(server.records.has('tasks/X-1'), false);
});

test('a change waits while the server is away and is saved when it is back', async () => {
  const server = new FakeServer();
  const a = openPage(server);
  await a.sync.start(ORG);
  server.fail = new TypeError('Failed to fetch');
  a.set(() => [task('T-1')]);
  await wait(70);
  assert.equal(a.sync.pending, true);
  assert.deepEqual(a.problems, ['Not saved yet']);
  await a.sync.start(ORG);
  await wait(10);
  assert.equal(a.rows.length, 1);
  server.fail = null;
  assert.equal(await a.sync.flush(500), true);
  assert.equal(server.records.has('tasks/T-1'), true);
});

test('what is added before the records could be loaded is saved once they are', async () => {
  const server = new FakeServer();
  const a = openPage(server);
  server.fail = new TypeError('Failed to fetch');
  assert.equal(await a.sync.start(ORG), false);
  a.set(() => [task('T-1')]);
  await wait(20);
  assert.equal(a.sync.pending, true);
  server.fail = null;
  await a.sync.poll();
  await wait(40);
  assert.equal(server.records.has('tasks/T-1'), true);
  assert.equal(a.sync.pending, false);
});

test('a refused change is undone and said out loud', async () => {
  const server = new FakeServer();
  const a = openPage(server);
  await a.sync.start(ORG);
  a.set(() => [task('T-1')]);
  await wait(40);
  server.fail = new ApiError(403, 'Your role can not do that');
  a.edit('T-1', { title: 'changed' });
  a.set(rows => [...rows, task('T-2')]);
  await wait(60);
  assert.deepEqual(a.rows, [task('T-1')]);
  assert.deepEqual(a.problems, ['Your change was not saved', 'Your change was not saved']);

  // Without the right to write, nothing is sent, and the page doesn't pretend that it was saved.
  const reader = new FakeServer();
  reader.write = false;
  const b = openPage(reader);
  await b.sync.start(ORG);
  b.set(() => [task('T-9')]);
  await wait(40);
  assert.equal(reader.puts, 0);
  assert.deepEqual(b.rows, []);
  assert.deepEqual(b.problems, ['Your change was not saved']);
});

test('a change made while another one is being saved is not lost', async () => {
  const server = new FakeServer();
  const a = openPage(server);
  await a.sync.start(ORG);
  a.set(() => [task('T-1', { n: 0 })]);
  for (let n = 1; n <= 20; n += 1) {
    a.edit('T-1', { n });
    if (n % 4 === 0) void a.sync.poll();
    await wait(4);
  }
  await wait(80);
  assert.equal(server.records.get('tasks/T-1')!.data.n, 20);
  assert.equal(a.row('T-1')!.n, 20);
});

test('a refused deletion brings the record back', async () => {
  const server = new FakeServer();
  const a = openPage(server);
  await a.sync.start(ORG);
  a.set(() => [task('T-1')]);
  await wait(40);
  server.fail = new ApiError(403, 'No');
  a.set(() => []);
  a.sync.remove('tasks', 'T-1');
  await wait(40);
  assert.deepEqual(a.rows, [task('T-1')]);
  assert.deepEqual(a.problems, ['This was not deleted']);
});

test('what an older version kept in the browser moves to the server once', async () => {
  const PREFIX = 'SCRIBBLE_ITSM_SERVER_V1_';
  const kept = new Map<string, string>([
    [`${PREFIX}TASKS`, JSON.stringify([task('TSK-400', { projectId: 'PRJ-10' }), { ...task('TSK-1'), tenantId: 'org-2' }])],
    [`${PREFIX}PROJECTS`, JSON.stringify([task('PRJ-10')])],
    [`${PREFIX}INVOICES`, JSON.stringify([task('INV-1')])],
    [`${PREFIX}TELEPHONY_CONFIGS`, JSON.stringify({ [ORG]: { providerType: 'twilio', providerLabel: 'Twilio', sipExtension: '12' } })],
  ]);
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  } as Storage;
  const added: Record<string, Row[]> = {};
  let online = false;
  const sync = {
    canWrite: (collection: string) => collection !== 'invoices',
    add: (collection: string, rows: WorkspaceRow[]) => void (added[collection] = rows as Row[]),
    flush: async () => online,
  };
  await importBrowserRecords(sync, ORG, storage);
  const first = structuredClone(added);
  assert.equal(added.tasks.length, 1);
  assert.equal(added.tasks[0].projectId, added.projects[0].id);
  assert.deepEqual(added.personal, [{ id: 'telephony', tenantId: ORG, value: { sipExtension: '12' } }]);
  assert.equal(added['telephony-settings'][0].providerType, 'twilio');
  assert.equal(added['telephony-settings'][0].sipExtension, undefined);

  // The server was away, so the next visit tries again and doesn't make a second copy.
  online = true;
  await importBrowserRecords(sync, ORG, storage);
  assert.deepEqual(added, first);
  assert.deepEqual([...kept.keys()].sort(), [`${PREFIX}INVOICES`, `${PREFIX}TASKS`]);
  assert.deepEqual(JSON.parse(kept.get(`${PREFIX}TASKS`)!).map((r: Row) => r.id), ['TSK-1']);
});

test('merging keeps deletions and takes the local value where both changed', () => {
  const base = { a: 1, b: 1, list: [{ id: 'x' }, { id: 'y' }], tags: ['p'] };
  const local = { a: 2, b: 1, list: [{ id: 'y' }], tags: ['p', 'mine'] };
  const remote = { a: 3, b: 5, list: [{ id: 'x' }, { id: 'y' }, { id: 'z' }], tags: ['p', 'theirs'] };
  assert.deepEqual(mergeChanges(base, local, remote), {
    a: 2, b: 5, list: [{ id: 'y' }, { id: 'z' }], tags: ['p', 'theirs', 'mine'],
  });
});
