import type { HttpTransport, TenantSummary, TenantUserRecord } from '@platform/ui-sdk';
import type { CreateTenantAdminPayload, ExportJobSummary, TenantMeta } from '../domain/adminModels';
import type { PlatformAdminRepository } from '../domain/ports';
import { createAdminGovernanceAdapter } from './adminGovernanceHttpAdapter';

export function createPlatformAdminRepository(transport: HttpTransport): PlatformAdminRepository {
  const governance = createAdminGovernanceAdapter(transport);
  return {
    ...governance,
    async listTenants(): Promise<TenantSummary[]> {
      const res = await transport.apiGet<{ tenants?: TenantSummary[] }>('/api/v1/admin/tenants');
      return res.tenants || [];
    },
    async createTenant(payload: CreateTenantAdminPayload): Promise<TenantSummary> {
      const res = await transport.apiPost<{ tenant: TenantSummary }>('/api/v1/admin/tenants', payload);
      return res.tenant;
    },
    async updateTenantSubscriptions(tenantId: string, payload: Record<string, unknown>): Promise<void> {
      await transport.apiPut(`/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/subscriptions`, payload);
    },
    async updateTenantStatus(tenantId: string, status: string): Promise<void> {
      await transport.apiPut(`/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/status`, { status });
    },
    async updateTenantQuotas(tenantId: string, maxUsersAllowed: number, customMonthlyCop: number): Promise<void> {
      await transport.apiPut(`/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/quotas`, {
        maxUsersAllowed,
        customMonthlyCop,
      });
    },
    async updateTenantBilling(tenantId: string, payload: Record<string, unknown>): Promise<void> {
      await transport.apiPut(`/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/billing`, payload);
    },
    async revokeTenantSessions(tenantId: string): Promise<void> {
      await transport.apiPost(`/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/revoke-sessions`, {});
    },
    async updateTenantMaintenance(tenantId: string, enabled: boolean, message: string): Promise<void> {
      await transport.apiPut(`/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/maintenance`, {
        maintenanceMode: enabled,
        maintenanceMessage: message,
      });
    },
    async getTenantMetadata(tenantId: string): Promise<TenantMeta | null> {
      const res = await transport.apiGet<{ metadata?: TenantMeta }>(
        `/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/metadata`
      );
      return res.metadata || null;
    },
    async updateTenantMetadata(tenantId: string, meta: TenantMeta): Promise<void> {
      await transport.apiPut(`/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/metadata`, meta);
    },
    async listTenantUsers(tenantId: string): Promise<TenantUserRecord[]> {
      const res = await transport.apiGet<{ users?: TenantUserRecord[] }>(
        `/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/users`
      );
      return res.users || [];
    },
    async createTenantUser(tenantId: string, payload: Record<string, unknown>): Promise<void> {
      await transport.apiPost(`/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/users`, payload);
    },
    async updateTenantUser(tenantId: string, userId: string, payload: Record<string, unknown>): Promise<void> {
      await transport.apiPut(
        `/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/users/${encodeURIComponent(userId)}`,
        payload
      );
    },
    async resetTenantUserPassword(tenantId: string, userId: string, password: string): Promise<void> {
      await transport.apiPost(
        `/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/users/${encodeURIComponent(userId)}/reset-password`,
        { password }
      );
    },
    async revokeTenantUserSessions(tenantId: string, userId: string): Promise<void> {
      await transport.apiPost(
        `/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/users/${encodeURIComponent(userId)}/revoke-sessions`,
        {}
      );
    },
    async deleteTenantUser(tenantId: string, userId: string): Promise<void> {
      await transport.apiDelete(
        `/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/users/${encodeURIComponent(userId)}`
      );
    },
    async listTenantExports(tenantId: string): Promise<ExportJobSummary[]> {
      const res = await transport.apiGet<{ jobs?: ExportJobSummary[] }>(
        `/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/exports`
      );
      return res.jobs || [];
    },
    async createTenantExport(tenantId: string, reason: string): Promise<void> {
      await transport.apiPost(`/api/v1/admin/tenants/${encodeURIComponent(tenantId)}/exports`, { reason });
    },
    getExportJobDownloadUrl(jobId: string): string {
      return `/api/v1/admin/exports/${encodeURIComponent(jobId)}/download`;
    },
  };
}
