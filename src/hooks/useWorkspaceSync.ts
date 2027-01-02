import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { workspaceApi } from '../services/api';
import { describeError, SERVER_MODE } from '../lib/serverMode';
import { importBrowserRecords } from '../lib/browserRecordImport';
import { WorkspaceSync, type WorkspaceRow } from '../lib/workspaceSync';

const LOOK_EVERY_MS = 15_000;

/** One engine for the signed-in page. Null in the browser edition, which keeps its records in this browser. */
export function useWorkspaceSync(
  showProblem: (problem: { title: string; description: string }) => void,
): WorkspaceSync | null {
  const showProblemRef = useRef(showProblem);
  showProblemRef.current = showProblem;
  const ref = useRef<WorkspaceSync | null>(null);
  if (SERVER_MODE && !ref.current) {
    ref.current = new WorkspaceSync({
      api: workspaceApi,
      describe: describeError,
      onProblem: problem => showProblemRef.current(problem),
    });
  }

  useEffect(() => {
    const sync = ref.current;
    if (!sync) return;
    const look = () => {
      if (document.visibilityState === 'visible') void sync.poll();
    };
    const warn = (event: BeforeUnloadEvent) => {
      if (sync.pending) event.preventDefault();
    };
    const timer = setInterval(look, LOOK_EVERY_MS);
    document.addEventListener('visibilitychange', look);
    window.addEventListener('beforeunload', warn);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
      window.removeEventListener('beforeunload', warn);
    };
  }, []);

  return ref.current;
}

/** Keeps one list of the page state in step with its collection on the server. */
export function useSyncedRows<T extends WorkspaceRow>(
  sync: WorkspaceSync | null,
  collection: string,
  rows: T[],
  setRows: Dispatch<SetStateAction<T[]>>,
): void {
  const bound = useRef(false);
  if (sync && !bound.current) {
    bound.current = true;
    sync.bind(collection, change => setRows(prev => change(prev) as T[]));
  }
  useEffect(() => sync?.observe(collection, rows), [sync, collection, rows]);
}

/** Opens an organization's records, and brings in what older versions of this page kept in the browser. */
export async function openWorkspace(sync: WorkspaceSync, organizationId: string): Promise<boolean> {
  const loaded = await sync.start(organizationId);
  if (loaded) void importBrowserRecords(sync, organizationId);
  return loaded;
}
