import type { CapabilityKey, ServiceManifest } from './manifest';
import type {
  BusinessPresetSpec,
  PricingMatrixCOP,
  RoleTemplateSpec,
  TenantSummary,
  UserProfileSummary,
} from './tenant';

export type PublicViewMode = 'landing' | 'login' | 'register' | 'app';
export type WorkstationViewMode = 'home' | 'service' | 'users' | 'activate-modules';

export interface LoginExtraOptions {
  readonly plane?: string;
  readonly fullName?: string;
  readonly internalRole?: string;
  readonly platformRole?: string;
  readonly platformPermissions?: readonly string[];
  readonly allowedTenants?: readonly string[];
  readonly requireDataReason?: boolean;
  readonly isCompanyAdmin?: boolean;
  readonly isDemo?: boolean;
  readonly companyTenant?: TenantSummary | null;
}

export interface ImpersonateOptions {
  readonly mode?: 'readonly' | 'readwrite';
  readonly reason?: string;
  readonly durationMinutes?: number;
}

export interface HttpTransport {
  readonly apiGet: <T>(path: string) => Promise<T>;
  readonly apiGetText: (path: string) => Promise<string>;
  readonly apiPost: <T>(path: string, body: unknown, idempotencyKey?: string) => Promise<T>;
  readonly apiPut: <T>(path: string, body: unknown) => Promise<T>;
  readonly apiDelete: <T>(path: string) => Promise<T>;
}

export interface CapabilityModalProps {
  readonly open: boolean;
  readonly payload: Record<string, unknown>;
  readonly apiPrefix: string;
  readonly zIndex: number;
  readonly onClose: () => void;
}

export interface SessionContextValue extends HttpTransport {
  readonly token: string;
  readonly plane: string;
  readonly role: string;
  readonly username: string;
  readonly userProfile: UserProfileSummary | null;
  readonly platformRole: string;
  readonly platformPermissions: readonly string[];
  readonly requireDataReason: boolean;
  readonly impersonating: boolean;
  readonly impersonationMode: string;
  readonly impersonationReason: string;
  readonly hasPlatformPermission: (perm: string) => boolean;
  readonly isCompanyAdmin: boolean;
  readonly isDemo: boolean;
  readonly isBootstrapping: boolean;
  readonly publicView: PublicViewMode;
  readonly setPublicView: (v: PublicViewMode) => void;
  readonly tenant: TenantSummary | null;
  readonly companyTenant: TenantSummary | null;
  readonly tenantsList: readonly TenantSummary[];
  readonly businessPresets: readonly BusinessPresetSpec[];
  readonly pricingCop: PricingMatrixCOP | null;
  readonly roleTemplates: readonly RoleTemplateSpec[];
  readonly loginWithToken: (
    tok: string,
    role: string,
    username: string,
    ten: TenantSummary | null,
    extra?: LoginExtraOptions
  ) => void;
  readonly startDemoSession: (rolePreview?: string) => Promise<void>;
  readonly impersonateTenant: (tenantId: string, opts?: ImpersonateOptions) => Promise<void>;
  readonly stopImpersonation: () => Promise<void>;
  readonly logout: () => Promise<void>;
  readonly refreshBootstrap: () => Promise<void>;
}

export interface LicenseContextValue {
  readonly catalog: readonly ServiceManifest[];
  readonly hasService: (serviceKey: string) => boolean;
  readonly hasModule: (moduleKey: string) => boolean;
  readonly hasSubmodule: (requiredModule: string, submoduleKey: string) => boolean;
  readonly hasFeature: (requiredModule: string, featureKey: string) => boolean;
  readonly hasCapability: (capabilityKey: CapabilityKey) => boolean;
  readonly hasPrintCapability: boolean;
}

export interface NavigationContextValue {
  readonly workstationView: WorkstationViewMode;
  readonly setWorkstationView: (view: WorkstationViewMode) => void;
  readonly activeServiceKey: string;
  readonly setActiveServiceKey: (key: string) => void;
  readonly activeModuleKey: string;
  readonly setActiveModuleKey: (key: string) => void;
  readonly activeSubmoduleKey: string;
  readonly setActiveSubmoduleKey: (key: string) => void;
  readonly roleViewFilter: string;
  readonly setRoleViewFilter: (role: string) => void;
  readonly navigateTo: (serviceKey: string, moduleKey?: string, payload?: Record<string, unknown>) => void;
  readonly incomingPayload: Record<string, unknown> | null;
  readonly clearIncomingPayload: () => void;
  readonly openHtmlPrintWindow: (html: string, title?: string) => void;
  readonly openCapabilityModal: (capabilityKey: CapabilityKey, payload: Record<string, unknown>) => Promise<void>;
  readonly requestPrintDocument: (payload: Record<string, unknown>) => Promise<void>;
}

export interface ToastContextValue {
  readonly toast: (msg: string) => void;
}

export type PlatformContextValue = SessionContextValue &
  LicenseContextValue &
  NavigationContextValue &
  ToastContextValue;
