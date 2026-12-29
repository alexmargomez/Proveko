import type { BusinessPresetSpec, PricingMatrixCOP, ServiceManifest } from '@platform/ui-sdk';

export interface OverviewKpis {
  readonly totalTenants: number;
  readonly activeTenants: number;
  readonly suspendedTenants: number;
  readonly maintenanceTenants: number;
  readonly demoTenants: number;
  readonly mrrCop: number;
  readonly activeFlags: number;
  readonly activeAnnouncements: number;
}

export interface ServiceHealthItem {
  readonly serviceKey: string;
  readonly apiPrefix: string;
  readonly targetUrl: string;
  readonly status: string;
  readonly latencyMs: number;
}

export interface RecentAuditSummary {
  readonly logId: string;
  readonly actorEmail: string;
  readonly actorRole: string;
  readonly action: string;
  readonly targetId: string;
  readonly tenantId: string;
  readonly reason: string;
  readonly createdAt: string;
}

export interface OverviewResponse {
  readonly kpis: OverviewKpis;
  readonly servicesHealth?: ServiceHealthItem[];
  readonly recentAudit?: RecentAuditSummary[];
}

export interface AnnouncementItem {
  readonly announcementId: string;
  readonly title: string;
  readonly message: string;
  readonly severity: string;
  readonly targetScope: string;
  readonly targetTenants: string[];
  readonly active: boolean;
  readonly createdBy: string;
  readonly createdAt: string;
}

export interface ServiceOverride {
  readonly serviceKey: string;
  readonly publiclySellable: boolean;
  readonly visibleInStore: boolean;
  readonly customExtraCop?: number;
  readonly customDisplayName?: string;
}

export interface PresetOverride {
  readonly presetKey: string;
  readonly visibleInStore: boolean;
  readonly customMonthlyCop?: number;
}

export interface CatalogOverrides {
  readonly services: Record<string, ServiceOverride>;
  readonly presets: Record<string, PresetOverride>;
  readonly pricing?: PricingMatrixCOP;
}

export interface CatalogAdminResponse {
  readonly catalog: ServiceManifest[];
  readonly presets: BusinessPresetSpec[];
  readonly pricing: PricingMatrixCOP;
  readonly overrides: CatalogOverrides;
}

export interface FeatureFlag {
  readonly flagKey: string;
  readonly displayName: string;
  readonly description: string;
  readonly enabledGlobal: boolean;
  readonly enabledTenants: string[];
  readonly disabledTenants: string[];
  readonly updatedBy?: string;
  readonly updatedAt?: string;
}

export interface MyAccountInfo {
  readonly userId?: string;
  readonly email?: string;
  readonly fullName?: string;
  readonly roleKey?: string;
  readonly mfaEnabled?: boolean;
  readonly mfaRequired?: boolean;
  readonly lastLoginAt?: string;
}

export interface TotpSetupPayload {
  readonly secret: string;
  readonly otpauthUri: string;
}

export interface PermissionItem {
  readonly key: string;
  readonly category: string;
  readonly label: string;
  readonly description: string;
  readonly sensitive?: boolean;
}

export interface PlatformRoleItem {
  readonly roleKey: string;
  readonly displayName: string;
  readonly description: string;
  readonly isSystem: boolean;
  readonly requireMfa: boolean;
  readonly requireDataReason: boolean;
  readonly permissions: string[];
}

export interface PlatformStaffUser {
  readonly userId: string;
  readonly email: string;
  readonly fullName: string;
  readonly roleKey: string;
  readonly status: string;
  readonly mfaEnabled: boolean;
  readonly mfaRequired: boolean;
  readonly allowedTenants: string[];
  readonly sessionVersion: number;
  readonly lastLoginAt: string;
}

export interface AuditEntry {
  readonly logId: string;
  readonly actorUserId: string;
  readonly actorEmail: string;
  readonly actorRole: string;
  readonly action: string;
  readonly targetType: string;
  readonly targetId: string;
  readonly tenantId: string;
  readonly reason: string;
  readonly before?: Record<string, unknown>;
  readonly after?: Record<string, unknown>;
  readonly ipAddress: string;
  readonly userAgent: string;
  readonly status: string;
  readonly createdAt: string;
}

export interface AuditFilterParams {
  readonly actor?: string;
  readonly action?: string;
  readonly tenantId?: string;
  readonly limit?: number;
}

export interface TenantMeta {
  readonly tenantId: string;
  readonly billingNotes: string;
  readonly supportTier: string;
  readonly accountManager: string;
}

export interface ExportJobSummary {
  readonly jobId: string;
  readonly tenantId: string;
  readonly companyName: string;
  readonly requestedBy: string;
  readonly reason: string;
  readonly servicesIncluded: string[];
  readonly status: string;
  readonly fileSizeBytes: number;
  readonly createdAt: string;
}

export interface CreateTenantAdminPayload {
  readonly companyName: string;
  readonly nit: string;
  readonly adminFullName: string;
  readonly adminUsername: string;
  readonly password: string;
  readonly businessPreset: string;
}
