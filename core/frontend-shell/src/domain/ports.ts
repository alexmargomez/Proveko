import type { ModuleActivationRecord, TenantSummary, TenantUserRecord } from '@platform/ui-sdk';
import type {
  AnnouncementItem,
  AuditEntry,
  AuditFilterParams,
  CatalogAdminResponse,
  CatalogOverrides,
  CreateTenantAdminPayload,
  ExportJobSummary,
  FeatureFlag,
  MyAccountInfo,
  OverviewResponse,
  PermissionItem,
  PlatformRoleItem,
  PlatformStaffUser,
  ServiceHealthItem,
  TenantMeta,
  TotpSetupPayload,
} from './adminModels';
import type { ClientAnnouncement, LoginResponse, RegisterTenantResponse } from './authModels';
import type { CompanyUserPayload, CompanyUsersBundle, ModuleActivationPayload } from './companyModels';

export interface CoreShellRepository {
  readonly loginCompany: (username: string, password: string) => Promise<LoginResponse>;
  readonly loginPlatformStaff: (email: string, password: string) => Promise<LoginResponse>;
  readonly verifyPlatformTotp: (challengeToken: string, code: string) => Promise<LoginResponse>;
  readonly registerTenant: (payload: Record<string, unknown>) => Promise<RegisterTenantResponse>;
  readonly listCompanyUsers: () => Promise<CompanyUsersBundle>;
  readonly createCompanyUser: (payload: CompanyUserPayload) => Promise<{ ok: boolean; user?: TenantUserRecord }>;
  readonly updateCompanyUser: (userId: string, payload: CompanyUserPayload) => Promise<void>;
  readonly deleteCompanyUser: (userId: string) => Promise<void>;
  readonly activateCompanyModules: (payload: ModuleActivationPayload) => Promise<void>;
  readonly fetchRemoteBundleSource: (moduleUrl: string) => Promise<string>;
}

export interface PlatformAdminRepository {
  readonly getOverview: () => Promise<OverviewResponse>;
  readonly getServicesHealth: () => Promise<ServiceHealthItem[]>;
  readonly listActivationRequests: () => Promise<ModuleActivationRecord[]>;
  readonly listClientAnnouncements: () => Promise<ClientAnnouncement[]>;
  readonly listAnnouncements: () => Promise<AnnouncementItem[]>;
  readonly createAnnouncement: (payload: Partial<AnnouncementItem>) => Promise<void>;
  readonly updateAnnouncement: (id: string, payload: Partial<AnnouncementItem>) => Promise<void>;
  readonly deleteAnnouncement: (id: string) => Promise<void>;
  readonly getCatalogBundle: () => Promise<CatalogAdminResponse>;
  readonly saveCatalogOverrides: (overrides: CatalogOverrides) => Promise<void>;
  readonly listFeatureFlags: () => Promise<FeatureFlag[]>;
  readonly upsertFeatureFlag: (flag: Partial<FeatureFlag>) => Promise<void>;
  readonly deleteFeatureFlag: (flagKey: string) => Promise<void>;
  readonly getMyAccount: () => Promise<MyAccountInfo | null>;
  readonly setupMyTotp: () => Promise<TotpSetupPayload>;
  readonly disableMyTotp: () => Promise<void>;
  readonly changeMyPassword: (currentPassword: string, newPassword: string) => Promise<void>;
  readonly listPermissions: () => Promise<PermissionItem[]>;
  readonly listRoles: () => Promise<PlatformRoleItem[]>;
  readonly createRole: (payload: Partial<PlatformRoleItem>) => Promise<PlatformRoleItem | null>;
  readonly updateRole: (roleKey: string, payload: Partial<PlatformRoleItem>) => Promise<void>;
  readonly deleteRole: (roleKey: string) => Promise<void>;
  readonly listStaffUsers: () => Promise<PlatformStaffUser[]>;
  readonly createStaffUser: (payload: Record<string, unknown>) => Promise<void>;
  readonly updateStaffUser: (userId: string, payload: Record<string, unknown>) => Promise<void>;
  readonly setupStaffTotp: (userId: string) => Promise<TotpSetupPayload>;
  readonly disableStaffTotp: (userId: string) => Promise<void>;
  readonly revokeStaffSessions: (userId: string) => Promise<void>;
  readonly listAuditLogs: (filter: AuditFilterParams) => Promise<AuditEntry[]>;
  readonly getAuditCsvExportUrl: (filter: AuditFilterParams) => string;
  readonly listTenants: () => Promise<TenantSummary[]>;
  readonly createTenant: (payload: CreateTenantAdminPayload) => Promise<TenantSummary>;
  readonly updateTenantSubscriptions: (tenantId: string, payload: Record<string, unknown>) => Promise<void>;
  readonly updateTenantStatus: (tenantId: string, status: string) => Promise<void>;
  readonly updateTenantQuotas: (tenantId: string, maxUsersAllowed: number, customMonthlyCop: number) => Promise<void>;
  readonly updateTenantBilling: (tenantId: string, payload: Record<string, unknown>) => Promise<void>;
  readonly revokeTenantSessions: (tenantId: string) => Promise<void>;
  readonly updateTenantMaintenance: (tenantId: string, enabled: boolean, message: string) => Promise<void>;
  readonly getTenantMetadata: (tenantId: string) => Promise<TenantMeta | null>;
  readonly updateTenantMetadata: (tenantId: string, meta: TenantMeta) => Promise<void>;
  readonly listTenantUsers: (tenantId: string) => Promise<TenantUserRecord[]>;
  readonly createTenantUser: (tenantId: string, payload: Record<string, unknown>) => Promise<void>;
  readonly updateTenantUser: (tenantId: string, userId: string, payload: Record<string, unknown>) => Promise<void>;
  readonly resetTenantUserPassword: (tenantId: string, userId: string, password: string) => Promise<void>;
  readonly revokeTenantUserSessions: (tenantId: string, userId: string) => Promise<void>;
  readonly deleteTenantUser: (tenantId: string, userId: string) => Promise<void>;
  readonly listTenantExports: (tenantId: string) => Promise<ExportJobSummary[]>;
  readonly createTenantExport: (tenantId: string, reason: string) => Promise<void>;
  readonly getExportJobDownloadUrl: (jobId: string) => string;
}
