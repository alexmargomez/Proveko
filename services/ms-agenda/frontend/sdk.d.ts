declare module '@platform/ui-sdk' {
  import * as React from 'react';

  export type CapabilityKey = 'document_print' | (string & {});

  export interface ModuleManifest {
    readonly moduleKey: string;
    readonly displayName: string;
    readonly tabIcon: string;
    readonly defaultActive: boolean;
    readonly summary: string;
  }

  export interface SubmoduleManifest {
    readonly submoduleKey: string;
    readonly displayName: string;
    readonly dependsOnModule: string;
    readonly defaultActive: boolean;
    readonly summary?: string;
  }

  export interface FeatureManifest {
    readonly featureKey: string;
    readonly displayName: string;
    readonly dependsOnModule: string;
    readonly dependsOnSubmodule?: string;
    readonly defaultActive: boolean;
  }

  export interface ServiceManifest {
    readonly serviceKey: string;
    readonly displayName: string;
    readonly icon: string;
    readonly apiPrefix: string;
    readonly uiBundlePath: string;
    readonly bundleHash?: string;
    readonly capabilities?: CapabilityKey[];
    readonly category: string;
    readonly summary: string;
    readonly modules: ModuleManifest[];
    readonly submodules?: SubmoduleManifest[];
    readonly features?: FeatureManifest[];
  }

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
    readonly activeServices: string[];
    readonly activeModules: string[];
    readonly activeSubmodules?: string[];
    readonly activeFeatures: string[];
    readonly createdAt: string;
  }

  export interface BusinessPresetSpec {
    readonly key: string;
    readonly name: string;
    readonly badge: string;
    readonly description: string;
    readonly baseMonthlyCop: number;
    readonly includedServices: string[];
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
    readonly recommendedServices: string[];
    readonly recommendedModules: string[];
  }

  export interface UserProfileSummary {
    readonly plane?: string;
    readonly userId: string;
    readonly username: string;
    readonly fullName: string;
    readonly internalRole: string;
    readonly isCompanyAdmin: boolean;
    readonly isDemo: boolean;
    readonly platformRole?: string;
    readonly platformPermissions?: string[];
    readonly allowedTenants?: string[];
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
    readonly allowedServices: string[];
    readonly allowedModules: string[];
    readonly status: string;
    readonly sessionVersion?: number;
    readonly createdAt: string;
  }

  export interface ModuleActivationRecord {
    readonly requestId: string;
    readonly tenantId: string;
    readonly companyName: string;
    readonly requestedBy: string;
    readonly addedServices: string[];
    readonly addedModules: string[];
    readonly addedSubmodules: string[];
    readonly addedFeatures: string[];
    readonly monthlyCopAfter: number;
    readonly status: string;
    readonly createdAt: string;
  }

  export type PublicViewMode = 'landing' | 'login' | 'register' | 'app';
  export type WorkstationViewMode = 'home' | 'service' | 'users' | 'activate-modules';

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

  export type CapabilityComponentMap = Record<string, React.ComponentType<CapabilityModalProps>>;

  export interface SessionContextValue extends HttpTransport {
    readonly token: string;
    readonly plane: string;
    readonly role: string;
    readonly username: string;
    readonly userProfile: UserProfileSummary | null;
    readonly platformRole: string;
    readonly platformPermissions: string[];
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
    readonly tenantsList: TenantSummary[];
    readonly businessPresets: BusinessPresetSpec[];
    readonly pricingCop: PricingMatrixCOP | null;
    readonly roleTemplates: RoleTemplateSpec[];
    readonly loginWithToken: (
      tok: string,
      role: string,
      username: string,
      ten: TenantSummary | null,
      extra?: {
        plane?: string;
        fullName?: string;
        internalRole?: string;
        platformRole?: string;
        platformPermissions?: string[];
        allowedTenants?: string[];
        requireDataReason?: boolean;
        isCompanyAdmin?: boolean;
        isDemo?: boolean;
        companyTenant?: TenantSummary | null;
      }
    ) => void;
    readonly startDemoSession: (rolePreview?: string) => Promise<void>;
    readonly impersonateTenant: (
      tenantId: string,
      opts?: { mode?: 'readonly' | 'readwrite'; reason?: string; durationMinutes?: number }
    ) => Promise<void>;
    readonly stopImpersonation: () => Promise<void>;
    readonly logout: () => Promise<void>;
    readonly refreshBootstrap: () => Promise<void>;
  }

  export interface LicenseContextValue {
    readonly catalog: ServiceManifest[];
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

  export const PlatformProvider: React.FC<{ children: React.ReactNode }>;
  export function useSession(): SessionContextValue;
  export function useLicensing(): LicenseContextValue;
  export function useNavigation(): NavigationContextValue;
  export function useToast(): ToastContextValue;
  export function usePlatform(): PlatformContextValue;

  export function createScopedTransport(base: HttpTransport, allowedApiPrefix: string): HttpTransport;
  export function useModalStackLayer(
    open: boolean,
    onEscape: () => void,
    options?: { readonly lockScroll?: boolean }
  ): { readonly zIndex: number; readonly isTop: boolean };

  export const ModuleGate: React.FC<{ module: string; children: React.ReactNode }>;
  export const SubmoduleGate: React.FC<{ module?: string; submodule: string; children: React.ReactNode }>;
  export const FeatureGate: React.FC<{ module?: string; feature: string; children: React.ReactNode }>;
  export const PkAutoCodeInput: React.FC<{ label: string; value: string }>;

  export type PkCircleIconTone = 'neutral' | 'primary' | 'emerald' | 'amber' | 'rose' | 'navy';
  export type PkCircleIconSize = 'sm' | 'md' | 'lg';
  export interface PkCircleIconProps {
    readonly icon: React.ReactNode;
    readonly label: string;
    readonly tone?: PkCircleIconTone;
    readonly size?: PkCircleIconSize;
    readonly active?: boolean;
    readonly disabled?: boolean;
    readonly onClick?: (ev: React.MouseEvent<HTMLButtonElement>) => void;
  }
  export const PkCircleIcon: React.FC<PkCircleIconProps>;

  export interface PkEntityPickerItem {
    readonly id: string;
    readonly title: string;
    readonly subtitle?: string;
    readonly badge?: string;
    readonly meta?: string;
    readonly searchText?: string;
  }
  export interface PkEntityPickerModalProps {
    readonly open: boolean;
    readonly title: string;
    readonly searchPlaceholder?: string;
    readonly emptyLabel?: string;
    readonly items: PkEntityPickerItem[];
    readonly selectedId?: string;
    readonly onSelect: (id: string) => void;
    readonly onClose: () => void;
    readonly maxWidth?: number;
  }
  export const PkEntityPickerModal: React.FC<PkEntityPickerModalProps>;

  export interface PkSelectProps<T> {
    readonly label: string;
    readonly items: T[];
    readonly value: string;
    readonly onChange: (newValue: string) => void;
    readonly getValue: (item: T) => string;
    readonly getLabel: (item: T) => string;
    readonly onCreateNew?: () => void;
    readonly createLabel?: string;
    readonly searchable?: boolean;
    readonly emptyLabel?: string;
    readonly placeholder?: string;
    readonly disabled?: boolean;
  }
  export function PkSelect<T>(props: PkSelectProps<T>): React.ReactElement;

  export interface PkSimpleOption {
    readonly value: string;
    readonly label: string;
    readonly sublabel?: string;
  }
  export interface PkSimpleSelectProps {
    readonly label?: string;
    readonly ariaLabel?: string;
    readonly options: PkSimpleOption[];
    readonly value: string;
    readonly onChange: (newValue: string) => void;
    readonly placeholder?: string;
    readonly allowClear?: boolean;
    readonly searchable?: boolean;
    readonly disabled?: boolean;
    readonly compact?: boolean;
    readonly onCreateNew?: () => void;
    readonly createLabel?: string;
  }
  export const PkSimpleSelect: React.FC<PkSimpleSelectProps>;

  export const PkViewSwitcher: React.FC<{
    title: string;
    subtitle?: string;
    mode: 'list' | 'create';
    onModeChange: (mode: 'list' | 'create') => void;
    listLabel?: string;
    createLabel?: string;
    count?: number;
    extraActions?: React.ReactNode;
  }>;

  export const PkModal: React.FC<{
    open: boolean;
    title: string;
    onClose: () => void;
    maxWidth?: number;
    children: React.ReactNode;
  }>;

  export const PkConfirmModal: React.FC<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => void;
    onCancel: () => void;
    busy?: boolean;
  }>;

  export const PkPrintButton: React.FC<{
    label?: string;
    payload: Record<string, unknown>;
    variant?: 'primary' | 'outline';
    hide80mm?: boolean;
  }>;

  export const PkKpiRow: React.FC<{ items: readonly { label: string; value: string; color?: string }[] }>;

  export interface PkProcessStep {
    step: number | string;
    label: string;
    sublabel?: string;
    status: 'done' | 'active' | 'error' | 'pending';
    tooltip?: string;
    onClick?: () => void;
  }
  export const PkProcessNodes: React.FC<{ steps: PkProcessStep[]; compact?: boolean }>;

  export interface PkLivePillTab {
    key: string;
    label: string;
    count?: number;
  }
  export const PkLiveHeader: React.FC<{
    title: string;
    liveLabel?: string;
    subtitle?: string;
    pills?: PkLivePillTab[];
    activePill?: string;
    onPillChange?: (key: string) => void;
    displayMode?: 'board' | 'table';
    onDisplayModeChange?: (mode: 'board' | 'table') => void;
    boardLabel?: string;
    tableLabel?: string;
    primaryActionLabel?: string;
    onPrimaryAction?: () => void;
    extraActions?: React.ReactNode;
  }>;

  export interface PkKanbanColumnSpec {
    key: string;
    title: string;
    dotColor: 'amber' | 'blue' | 'purple' | 'emerald' | 'rose' | 'slate';
    count: number;
    emptyText?: string;
    children?: React.ReactNode;
  }
  export const PkKanbanBoard: React.FC<{ columns: PkKanbanColumnSpec[] }>;

  export interface PkTicketLineItem {
    qty?: string | number;
    name: string;
    amount?: string;
  }
  export interface PkTicketCardProps {
    code: string;
    timeAgo?: string;
    channelBadge?: { label: string; tone?: 'coral' | 'blue' | 'purple' | 'emerald' | 'amber' | 'slate' };
    title: string;
    subtitle?: string;
    metaLine?: string;
    items?: PkTicketLineItem[];
    highlightNote?: string;
    totalLabel?: string;
    totalValue?: string;
    paymentLabel?: string;
    statusPill?: { label: string; tone: 'amber' | 'blue' | 'purple' | 'emerald' | 'rose' | 'slate' };
    processNodes?: PkProcessStep[];
    extraBody?: React.ReactNode;
    primaryAction?: {
      label: string;
      tone: 'coral' | 'blue' | 'purple' | 'emerald' | 'amber' | 'navy';
      onClick: () => void;
      disabled?: boolean;
    };
    secondaryActions?: React.ReactNode;
  }
  export const PkTicketCard: React.FC<PkTicketCardProps>;

  export interface PkTypeCardOption {
    key: string;
    icon: string;
    title: string;
    description: string;
    badge?: string;
  }
  export const PkTypeCards: React.FC<{
    label?: string;
    options: PkTypeCardOption[];
    value: string;
    onChange: (key: string) => void;
    disabled?: boolean;
  }>;

  export const PkFullscreenDialog: React.FC<{
    open: boolean;
    title: string;
    subtitle?: string;
    badge?: { label: string; tone?: 'blue' | 'emerald' | 'amber' | 'rose' | 'slate' };
    onClose: () => void;
    subheader?: React.ReactNode;
    footerLeft?: React.ReactNode;
    footerActions?: React.ReactNode;
    children: React.ReactNode;
  }>;

  export const PkProgressBar: React.FC<{
    label?: string;
    valueLabel?: string;
    pct: number;
    tone?: 'emerald' | 'blue' | 'amber' | 'rose' | 'purple';
  }>;

  export const PkDistributionStrip: React.FC<{
    title?: string;
    segments: readonly { label: string; value: number; displayValue: string; color: string }[];
  }>;

  export function useAsyncAction(): {
    readonly busy: boolean;
    readonly run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  };

  export function formatCop(amount: number): string;
  export function downloadCsvUtf8(
    filename: string,
    headers: string[],
    rows: (readonly (string | number)[])[]
  ): void;
  export function normalizeSearchToken(raw: string): string;
}
