import type { HttpTransport, ModuleActivationRecord } from '@platform/ui-sdk';
import type {
  AnnouncementItem,
  AuditEntry,
  AuditFilterParams,
  CatalogAdminResponse,
  CatalogOverrides,
  FeatureFlag,
  MyAccountInfo,
  OverviewResponse,
  PermissionItem,
  PlatformRoleItem,
  PlatformStaffUser,
  ServiceHealthItem,
  TotpSetupPayload,
} from '../domain/adminModels';
import type { ClientAnnouncement } from '../domain/authModels';

function buildAuditQuery(filter: AuditFilterParams): string {
  const qs = new URLSearchParams();
  if (filter.tenantId?.trim()) qs.set('tenantId', filter.tenantId.trim());
  if (filter.actor?.trim()) qs.set('actor', filter.actor.trim());
  if (filter.action?.trim()) qs.set('action', filter.action.trim());
  if (filter.limit) qs.set('limit', String(filter.limit));
  return qs.toString();
}

export function createAdminGovernanceAdapter(transport: HttpTransport) {
  return {
    async getOverview(): Promise<OverviewResponse> {
      return transport.apiGet<OverviewResponse>('/api/v1/admin/overview');
    },
    async getServicesHealth(): Promise<ServiceHealthItem[]> {
      const res = await transport.apiGet<{ services?: ServiceHealthItem[] }>('/api/v1/admin/services/health');
      return res.services || [];
    },
    async listActivationRequests(): Promise<ModuleActivationRecord[]> {
      const res = await transport.apiGet<{ requests?: ModuleActivationRecord[] }>('/api/v1/admin/activation-requests');
      return res.requests || [];
    },
    async listClientAnnouncements(): Promise<ClientAnnouncement[]> {
      const res = await transport.apiGet<{ announcements?: ClientAnnouncement[] }>('/api/v1/admin/client-announcements');
      return res.announcements || [];
    },
    async listAnnouncements(): Promise<AnnouncementItem[]> {
      const res = await transport.apiGet<{ announcements?: AnnouncementItem[] }>('/api/v1/admin/announcements');
      return res.announcements || [];
    },
    async createAnnouncement(payload: Partial<AnnouncementItem>): Promise<void> {
      await transport.apiPost('/api/v1/admin/announcements', payload);
    },
    async updateAnnouncement(id: string, payload: Partial<AnnouncementItem>): Promise<void> {
      await transport.apiPut(`/api/v1/admin/announcements/${encodeURIComponent(id)}`, payload);
    },
    async deleteAnnouncement(id: string): Promise<void> {
      await transport.apiDelete(`/api/v1/admin/announcements/${encodeURIComponent(id)}`);
    },
    async getCatalogBundle(): Promise<CatalogAdminResponse> {
      return transport.apiGet<CatalogAdminResponse>('/api/v1/admin/catalog');
    },
    async saveCatalogOverrides(overrides: CatalogOverrides): Promise<void> {
      await transport.apiPut('/api/v1/admin/catalog/overrides', overrides);
    },
    async listFeatureFlags(): Promise<FeatureFlag[]> {
      const res = await transport.apiGet<{ flags?: FeatureFlag[] }>('/api/v1/admin/feature-flags');
      return res.flags || [];
    },
    async upsertFeatureFlag(flag: Partial<FeatureFlag>): Promise<void> {
      await transport.apiPut('/api/v1/admin/feature-flags', flag);
    },
    async deleteFeatureFlag(flagKey: string): Promise<void> {
      await transport.apiDelete(`/api/v1/admin/feature-flags/${encodeURIComponent(flagKey)}`);
    },
    async getMyAccount(): Promise<MyAccountInfo | null> {
      const res = await transport.apiGet<{ me?: MyAccountInfo }>('/api/v1/admin/me');
      return res.me || null;
    },
    async setupMyTotp(): Promise<TotpSetupPayload> {
      const res = await transport.apiPost<{ totp: TotpSetupPayload }>('/api/v1/admin/me/totp/setup', {});
      return res.totp;
    },
    async disableMyTotp(): Promise<void> {
      await transport.apiDelete('/api/v1/admin/me/totp');
    },
    async changeMyPassword(currentPassword: string, newPassword: string): Promise<void> {
      await transport.apiPut('/api/v1/admin/me/password', { currentPassword, newPassword });
    },
    async listPermissions(): Promise<PermissionItem[]> {
      const res = await transport.apiGet<{ permissions?: PermissionItem[] }>('/api/v1/admin/staff/permissions');
      return res.permissions || [];
    },
    async listRoles(): Promise<PlatformRoleItem[]> {
      const res = await transport.apiGet<{ roles?: PlatformRoleItem[] }>('/api/v1/admin/staff/roles');
      return res.roles || [];
    },
    async createRole(payload: Partial<PlatformRoleItem>): Promise<PlatformRoleItem | null> {
      const res = await transport.apiPost<{ role?: PlatformRoleItem }>('/api/v1/admin/staff/roles', payload);
      return res.role || null;
    },
    async updateRole(roleKey: string, payload: Partial<PlatformRoleItem>): Promise<void> {
      await transport.apiPut(`/api/v1/admin/staff/roles/${encodeURIComponent(roleKey)}`, payload);
    },
    async deleteRole(roleKey: string): Promise<void> {
      await transport.apiDelete(`/api/v1/admin/staff/roles/${encodeURIComponent(roleKey)}`);
    },
    async listStaffUsers(): Promise<PlatformStaffUser[]> {
      const res = await transport.apiGet<{ users?: PlatformStaffUser[] }>('/api/v1/admin/staff/users');
      return res.users || [];
    },
    async createStaffUser(payload: Record<string, unknown>): Promise<void> {
      await transport.apiPost('/api/v1/admin/staff/users', payload);
    },
    async updateStaffUser(userId: string, payload: Record<string, unknown>): Promise<void> {
      await transport.apiPut(`/api/v1/admin/staff/users/${encodeURIComponent(userId)}`, payload);
    },
    async setupStaffTotp(userId: string): Promise<TotpSetupPayload> {
      const res = await transport.apiPost<{ totp: TotpSetupPayload }>(
        `/api/v1/admin/staff/users/${encodeURIComponent(userId)}/totp/setup`,
        {}
      );
      return res.totp;
    },
    async disableStaffTotp(userId: string): Promise<void> {
      await transport.apiDelete(`/api/v1/admin/staff/users/${encodeURIComponent(userId)}/totp`);
    },
    async revokeStaffSessions(userId: string): Promise<void> {
      await transport.apiPost(`/api/v1/admin/staff/users/${encodeURIComponent(userId)}/revoke-sessions`, {});
    },
    async listAuditLogs(filter: AuditFilterParams): Promise<AuditEntry[]> {
      const qs = buildAuditQuery(filter);
      const res = await transport.apiGet<{ logs?: AuditEntry[] }>(`/api/v1/admin/audit${qs ? `?${qs}` : ''}`);
      return res.logs || [];
    },
    getAuditCsvExportUrl(filter: AuditFilterParams): string {
      const qs = buildAuditQuery(filter);
      return `/api/v1/admin/audit/export-csv${qs ? `?${qs}` : ''}`;
    },
  };
}
