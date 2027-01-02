import type {
  AuditLogDto,
  AuditLogEntry,
  IamMemberDto,
  IamRoleDto,
  KnowledgeArticle,
  KnowledgeArticleDto,
  ManagedDeviceDto,
  NotificationDto,
  OperationsReportSummaryDto,
  PlatformSettingDto,
  TicketWorkflowRule,
  TicketWorkflowRuleDto,
  WorkflowDto,
} from '@scribble-it/types';
import { defaultHttpClient, ScribbleHttpClient } from './httpClient';

export type {
  AuditLogDto,
  IamMemberDto,
  IamRoleDto,
  KnowledgeArticleDto,
  ManagedDeviceDto,
  NotificationDto,
  OperationsReportSummaryDto,
  PlatformSettingDto,
  WorkflowDto,
};

export function mapKnowledgeDto(dto: KnowledgeArticleDto): KnowledgeArticle {
  return {
    id: dto.id,
    tenantId: dto.organization_id,
    title: dto.title,
    category: dto.category,
    visibility: dto.visibility,
    author: dto.author_name,
    views: dto.views,
    helpfulVotes: dto.helpful_votes,
    tags: dto.tags || [],
    content: dto.content,
    updatedAt: dto.updated_at,
  };
}

export function mapAuditLogDto(dto: AuditLogDto): AuditLogEntry {
  return {
    id: dto.id,
    tenantId: dto.organization_id || 'global',
    timestamp: dto.created_at,
    actor: dto.actor_email,
    module: dto.module,
    action: dto.action,
    targetId: dto.target_id || '-',
    detail: dto.detail,
  };
}

export function mapTicketRuleDto(dto: TicketWorkflowRuleDto): TicketWorkflowRule {
  return {
    id: dto.id,
    tenantId: dto.organization_id,
    name: dto.name,
    active: dto.active,
    sourceChannel: dto.source_channel,
    matchCategory: dto.match_category,
    matchPriority: dto.match_priority,
    assignToQueue: dto.assign_to_queue,
    overrideSlaHours: dto.override_sla_hours ?? undefined,
    autoEscalateAfterMins: dto.auto_escalate_after_mins ?? undefined,
    allowedTransitions: dto.allowed_transitions,
    notifyRoles: dto.notify_roles,
    executionCount: dto.execution_count,
    updatedAt: dto.updated_at.slice(0, 10),
  };
}

export function createOperationsApi(http: ScribbleHttpClient) {
  return {
    async listKnowledge(params?: {
      category?: string;
      search?: string;
    }): Promise<KnowledgeArticleDto[]> {
      return http.request<KnowledgeArticleDto[]>('/knowledge', { query: params });
    },

    async createKnowledge(payload: {
      title: string;
      category?: string;
      visibility?: 'public' | 'internal';
      tags?: string[];
      content?: string;
    }): Promise<KnowledgeArticleDto> {
      return http.request<KnowledgeArticleDto>('/knowledge', { method: 'POST', body: payload });
    },

    async voteKnowledgeHelpful(id: string): Promise<KnowledgeArticleDto> {
      return http.request<KnowledgeArticleDto>(`/knowledge/${id}/helpful`, { method: 'POST' });
    },

    async listWorkflows(): Promise<WorkflowDto[]> {
      return http.request<WorkflowDto[]>('/workflows');
    },

    async executeWorkflow(id: string): Promise<WorkflowDto> {
      return http.request<WorkflowDto>(`/workflows/${id}/execute`, { method: 'POST' });
    },

    async listTicketRules(): Promise<TicketWorkflowRuleDto[]> {
      return http.request<TicketWorkflowRuleDto[]>('/ticket-workflows');
    },

    async createTicketRule(
      rule: Omit<TicketWorkflowRule, 'id' | 'tenantId' | 'executionCount' | 'updatedAt'>,
    ): Promise<TicketWorkflowRuleDto> {
      return http.request<TicketWorkflowRuleDto>('/ticket-workflows', {
        method: 'POST',
        body: {
          name: rule.name,
          active: rule.active,
          source_channel: rule.sourceChannel,
          match_category: rule.matchCategory,
          match_priority: rule.matchPriority,
          assign_to_queue: rule.assignToQueue,
          override_sla_hours: rule.overrideSlaHours,
          auto_escalate_after_mins: rule.autoEscalateAfterMins,
          allowed_transitions: rule.allowedTransitions,
          notify_roles: rule.notifyRoles,
        },
      });
    },

    async setTicketRuleActive(id: string, active: boolean): Promise<TicketWorkflowRuleDto> {
      return http.request<TicketWorkflowRuleDto>(`/ticket-workflows/${id}`, { method: 'PATCH', body: { active } });
    },

    async deleteTicketRule(id: string): Promise<void> {
      return http.request<void>(`/ticket-workflows/${id}`, { method: 'DELETE' });
    },

    async listNotifications(unreadOnly = false): Promise<NotificationDto[]> {
      return http.request<NotificationDto[]>('/notifications', {
        query: { unread_only: unreadOnly },
      });
    },

    async markNotificationRead(id: string): Promise<NotificationDto> {
      return http.request<NotificationDto>(`/notifications/${id}/read`, { method: 'POST' });
    },

    async getReportSummary(): Promise<OperationsReportSummaryDto> {
      return http.request<OperationsReportSummaryDto>('/reports/summary');
    },

    async listAuditLogs(limit = 100): Promise<AuditLogDto[]> {
      const payload = await http.request<AuditLogDto[] | { items?: AuditLogDto[] }>('/audit-logs', {
        query: { limit },
      });
      if (Array.isArray(payload)) return payload;
      return Array.isArray(payload?.items) ? payload.items : [];
    },

    async listIamRoles(): Promise<IamRoleDto[]> {
      return http.request<IamRoleDto[]>('/iam/roles');
    },

    async createIamRole(payload: {
      slug: string;
      name: string;
      description?: string;
      permission_scopes: string[];
      mfa_required?: boolean;
      sso_only?: boolean;
    }): Promise<IamRoleDto> {
      return http.request<IamRoleDto>('/iam/roles', { method: 'POST', body: payload });
    },

    async deleteIamRole(id: string): Promise<void> {
      return http.request<void>(`/iam/roles/${id}`, { method: 'DELETE' });
    },

    async listIamMembers(): Promise<IamMemberDto[]> {
      return http.request<IamMemberDto[]>('/iam/members');
    },

    async createIamMember(
      organizationId: string,
      payload: {
        email: string;
        full_name: string;
        temporary_password: string;
        portal_type: string;
        role_slugs?: string[];
        mfa_required?: boolean;
      },
    ): Promise<IamMemberDto> {
      return http.request<IamMemberDto>(`/organizations/${organizationId}/members`, {
        method: 'POST',
        body: payload,
      });
    },

    async removeIamMember(organizationId: string, userId: string): Promise<void> {
      return http.request<void>(`/organizations/${organizationId}/members/${userId}`, { method: 'DELETE' });
    },

    async setIamMemberSuspended(userId: string, suspended: boolean): Promise<IamMemberDto> {
      return http.request<IamMemberDto>(`/iam/members/${userId}/${suspended ? 'suspend' : 'restore'}`, {
        method: 'PATCH',
      });
    },

    async updateIamMemberRoles(userId: string, roleSlugs: string[]): Promise<IamMemberDto> {
      return http.request<IamMemberDto>(`/iam/members/${userId}/roles`, {
        method: 'PUT',
        body: { role_slugs: roleSlugs },
      });
    },

    async listIamDevices(): Promise<ManagedDeviceDto[]> {
      return http.request<ManagedDeviceDto[]>('/iam/devices');
    },

    async revokeIamDevice(deviceId: string): Promise<void> {
      return http.request<void>(`/iam/devices/${encodeURIComponent(deviceId)}/revoke`, {
        method: 'POST',
      });
    },

    async listGovernanceSettings(): Promise<PlatformSettingDto[]> {
      return http.request<PlatformSettingDto[]>('/governance/settings');
    },
  };
}

export const operationsApi = createOperationsApi(defaultHttpClient);
