import type { WorkspaceFeedDto, WorkspaceRecordDto } from '@scribble-it/types';
import { defaultHttpClient, ScribbleHttpClient } from './httpClient';

export type { WorkspaceFeedDto, WorkspaceRecordDto };

/** Tasks, projects, wiki pages, war rooms and the other workspace records (/api/v1/workspace/*). */
export function createWorkspaceApi(http: ScribbleHttpClient) {
  const path = (collection: string, id: string) =>
    `/workspace/records/${encodeURIComponent(collection)}/${encodeURIComponent(id)}`;
  return {
    async list(params: { cursor?: string | null; changed_since?: string } = {}): Promise<WorkspaceFeedDto> {
      return http.request<WorkspaceFeedDto>('/workspace/records', { query: params });
    },

    /** Creates the record when baseVersion is left out. Answers 409 with the current record when it is stale. */
    async put(
      collection: string,
      id: string,
      data: Record<string, unknown>,
      baseVersion?: number,
    ): Promise<WorkspaceRecordDto> {
      return http.request<WorkspaceRecordDto>(path(collection, id), {
        method: 'PUT',
        body: { data, ...(baseVersion ? { base_version: baseVersion } : {}) },
      });
    },

    async remove(collection: string, id: string): Promise<void> {
      return http.request<void>(path(collection, id), { method: 'DELETE' });
    },

    async countFormSubmission(id: string): Promise<WorkspaceRecordDto> {
      return http.request<WorkspaceRecordDto>(
        `/workspace/custom-forms/${encodeURIComponent(id)}/submissions`,
        { method: 'POST' },
      );
    },
  };
}

export type WorkspaceApi = ReturnType<typeof createWorkspaceApi>;
export const workspaceApi = createWorkspaceApi(defaultHttpClient);
