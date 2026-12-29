export interface TenantSummary {
  readonly id?: string;
  readonly tenantId: string;
  readonly companyName: string;
  readonly nit: string;
  readonly adminUsername: string;
  readonly dbName: string;
  readonly businessPreset: string;
  readonly paymentStatus?: string;
  readonly monthlyCop?: number;
  readonly customMonthlyCop?: number;
  readonly maxUsersAllowed?: number;
  readonly sessionVersion?: number;
  readonly maintenanceMode?: boolean;
  readonly maintenanceMessage?: string;
  readonly isDemo?: boolean;
  readonly status: string;
  readonly activeServices: readonly string[];
  readonly activeModules: readonly string[];
  readonly activeSubmodules?: readonly string[];
  readonly activeFeatures: readonly string[];
  readonly createdAt: string;
}

export interface BusinessPresetSpec {
  readonly key: string;
  readonly name: string;
  readonly badge: string;
  readonly description: string;
  readonly baseMonthlyCop: number;
  readonly includedServices: readonly string[];
}

export interface PricingMatrixCOP {
  readonly extraServiceCop: number;
  readonly extraModuleCop: number;
  readonly extraSubmoduleCop: number;
  readonly extraFeatureCop: number;
}

export interface RoleTemplateSpec {
  readonly roleKey: string;
  readonly displayName: string;
  readonly description: string;
  readonly isCompanyAdmin: boolean;
  readonly recommendedServices: readonly string[];
  readonly recommendedModules: readonly string[];
}

export interface UserProfileSummary {
  readonly plane?: 'tenant' | 'platform' | string;
  readonly userId: string;
  readonly username: string;
  readonly fullName: string;
  readonly internalRole: string;
  readonly isCompanyAdmin: boolean;
  readonly isDemo: boolean;
  readonly platformRole?: string;
  readonly platformPermissions?: readonly string[];
  readonly allowedTenants?: readonly string[];
  readonly requireDataReason?: boolean;
  readonly impersonating?: boolean;
  readonly impersonationMode?: string;
  readonly impersonationReason?: string;
}

export interface TenantUserRecord {
  readonly userId: string;
  readonly tenantId: string;
  readonly username: string;
  readonly email: string;
  readonly fullName: string;
  readonly internalRole: string;
  readonly isCompanyAdmin: boolean;
  readonly allowedServices: readonly string[];
  readonly allowedModules: readonly string[];
  readonly status: string;
  readonly sessionVersion?: number;
  readonly createdAt: string;
}

export interface ModuleActivationRecord {
  readonly requestId: string;
  readonly tenantId: string;
  readonly companyName: string;
  readonly requestedBy: string;
  readonly addedServices: readonly string[];
  readonly addedModules: readonly string[];
  readonly addedSubmodules: readonly string[];
  readonly addedFeatures: readonly string[];
  readonly monthlyCopAfter: number;
  readonly status: string;
  readonly createdAt: string;
}
