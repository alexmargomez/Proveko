import { useCallback } from 'react';
import type { HttpTransport, ImpersonateOptions, LoginExtraOptions } from '../../domain/contracts';
import type { ServiceManifest } from '../../domain/manifest';
import type { TenantSummary, UserProfileSummary } from '../../domain/tenant';
import { writeLocalFlag, writeStoredNav } from '../../infrastructure/storageAdapter';

interface SessionActionsDeps {
  readonly transport: HttpTransport;
  readonly catalog: readonly ServiceManifest[];
  readonly toast: (msg: string) => void;
  readonly loginWithToken: (
    tok: string,
    role: string,
    username: string,
    ten: TenantSummary | null,
    extra?: LoginExtraOptions
  ) => void;
  readonly setToken: (v: string) => void;
  readonly setHasSession: (v: boolean) => void;
  readonly setRole: (v: string) => void;
  readonly setUsername: (v: string) => void;
  readonly setTenant: (v: TenantSummary | null) => void;
  readonly setCompanyTenant: (v: TenantSummary | null) => void;
  readonly setUserProfile: (
    fn: (prev: UserProfileSummary | null) => UserProfileSummary | null
  ) => void;
  readonly onEnterWorkstation: (view: 'home' | 'service') => void;
  readonly onCatalogLoaded: (catalog: ServiceManifest[], tenant: TenantSummary | null) => void;
  readonly clearLocalSession: () => void;
}

export function useSessionActions(deps: SessionActionsDeps) {
  const {
    transport, catalog, toast, loginWithToken, setToken, setHasSession,
    setRole, setUsername, setTenant, setCompanyTenant, setUserProfile,
    onEnterWorkstation, onCatalogLoaded, clearLocalSession,
  } = deps;

  const startDemoSession = useCallback(
    async (rolePreview = 'admin_empresa') => {
      const resp = await transport.apiPost<{
        token: string;
        role: string;
        internalRole?: string;
        username: string;
        fullName?: string;
        isCompanyAdmin?: boolean;
        tenant: TenantSummary;
        companyTenant?: TenantSummary;
      }>('/api/v1/core/demo-session', { rolePreview });
      loginWithToken(resp.token, resp.role, resp.username, resp.tenant, {
        plane: 'tenant',
        fullName: resp.fullName,
        internalRole: resp.internalRole,
        isCompanyAdmin: resp.isCompanyAdmin,
        isDemo: true,
        companyTenant: resp.companyTenant || resp.tenant,
      });
      if (rolePreview !== 'admin_empresa') onEnterWorkstation('service');
      onCatalogLoaded([...catalog], resp.tenant);
    },
    [catalog, loginWithToken, onCatalogLoaded, onEnterWorkstation, transport]
  );

  const impersonateTenant = useCallback(
    async (tenantId: string, opts?: ImpersonateOptions) => {
      const resp = await transport.apiPost<{
        token: string;
        plane?: string;
        role: string;
        platformRole?: string;
        platformPermissions?: string[];
        impersonationMode?: string;
        impersonationReason?: string;
        username: string;
        tenant: TenantSummary;
        companyTenant?: TenantSummary;
      }>('/api/v1/core/impersonate', {
        tenantId,
        mode: opts?.mode || 'readonly',
        reason: opts?.reason || '',
        durationMinutes: opts?.durationMinutes || 30,
      });
      writeLocalFlag('pk_jwt', '');
      writeLocalFlag('pk_has_session', '1');
      writeLocalFlag('pk_role', resp.role);
      writeLocalFlag('pk_user', resp.username);
      writeLocalFlag('pk_plane', resp.plane || 'platform');
      writeStoredNav('pk_impersonating', '1');
      setToken(resp.token);
      setHasSession(true);
      setRole(resp.role);
      setUsername(resp.username);
      setTenant(resp.tenant);
      setCompanyTenant(resp.companyTenant || resp.tenant);
      setUserProfile((prev) => ({
        ...(prev || {
          userId: '',
          username: resp.username,
          fullName: resp.username,
          internalRole: resp.platformRole || resp.role,
          isCompanyAdmin: resp.impersonationMode === 'readwrite',
          isDemo: Boolean(resp.tenant?.isDemo),
        }),
        plane: resp.plane || 'platform',
        platformRole: resp.platformRole || prev?.platformRole,
        platformPermissions: resp.platformPermissions || prev?.platformPermissions,
        impersonating: true,
        impersonationMode: resp.impersonationMode || opts?.mode || 'readonly',
        impersonationReason: resp.impersonationReason || opts?.reason || '',
      }));
      onEnterWorkstation('home');
      onCatalogLoaded([...catalog], resp.tenant);
      toast(
        `Soporte ${resp.impersonationMode === 'readwrite' ? 'Lectura/Escritura' : 'Solo Lectura'} en ${resp.tenant.companyName}`
      );
    },
    [
      catalog, onCatalogLoaded, onEnterWorkstation, setCompanyTenant, setHasSession,
      setRole, setTenant, setToken, setUserProfile, setUsername, toast, transport,
    ]
  );

  const stopImpersonation = useCallback(async () => {
    try {
      const resp = await transport.apiPost<{
        token: string;
        tenant?: TenantSummary | null;
        companyTenant?: TenantSummary | null;
      }>('/api/v1/core/stop-impersonation', {});
      writeStoredNav('pk_impersonating', '');
      setToken(resp.token);
      if (resp.tenant !== undefined) {
        setTenant(resp.tenant || null);
        setCompanyTenant(resp.companyTenant || resp.tenant || null);
      }
      setUserProfile((prev) =>
        prev ? { ...prev, impersonating: false, impersonationMode: '', impersonationReason: '' } : prev
      );
    } catch {
      writeStoredNav('pk_impersonating', '');
    }
  }, [setCompanyTenant, setTenant, setToken, setUserProfile, transport]);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/v1/core/logout', { method: 'POST', credentials: 'include' });
    } catch {}
    clearLocalSession();
  }, [clearLocalSession]);

  return { startDemoSession, impersonateTenant, stopImpersonation, logout };
}
