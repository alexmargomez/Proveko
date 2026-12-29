import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LoginExtraOptions, PublicViewMode, SessionContextValue } from '../../domain/contracts';
import type { ServiceManifest } from '../../domain/manifest';
import type { TenantSummary, UserProfileSummary } from '../../domain/tenant';
import { createBaseHttpTransport } from '../../infrastructure/httpTransport';
import {
  clearLocalSessionStorage,
  readLocalFlag,
  readStoredNav,
  writeLocalFlag,
  writeStoredNav,
} from '../../infrastructure/storageAdapter';
import {
  fetchBootstrapData,
  persistRoleAndUsername,
  usePublicCatalogLoader,
} from './useBootstrapLoader';
import { useSessionActions } from './useSessionActions';

interface SessionHooksInput {
  readonly toast: (msg: string) => void;
  readonly onSessionCleared: () => void;
  readonly onCatalogLoaded: (catalog: ServiceManifest[], tenant: TenantSummary | null) => void;
  readonly onEnterWorkstation: (view: 'home' | 'service') => void;
  readonly onNonAdminRedirect: () => void;
}

export function useSessionState(input: SessionHooksInput): {
  readonly sessionValue: SessionContextValue;
  readonly catalog: readonly ServiceManifest[];
} {
  const { toast, onSessionCleared, onCatalogLoaded, onEnterWorkstation, onNonAdminRedirect } = input;
  const [token, setToken] = useState<string>('');
  const [hasSession, setHasSession] = useState<boolean>(() => {
    writeLocalFlag('pk_jwt', '');
    return readLocalFlag('pk_has_session') === '1';
  });
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(() => readLocalFlag('pk_has_session') === '1');
  const [role, setRole] = useState<string>(() => readLocalFlag('pk_role') || 'cliente');
  const [username, setUsername] = useState<string>(() => readLocalFlag('pk_user') || '');
  const [userProfile, setUserProfile] = useState<UserProfileSummary | null>(null);
  const [publicView, setPublicViewState] = useState<PublicViewMode>(() =>
    readLocalFlag('pk_has_session') === '1' ? 'app' : readStoredNav<PublicViewMode>('pk_pub_view', 'landing')
  );
  const [tenant, setTenant] = useState<TenantSummary | null>(null);
  const [companyTenant, setCompanyTenant] = useState<TenantSummary | null>(null);
  const [tenantsList, setTenantsList] = useState<TenantSummary[]>([]);

  const { catalog, businessPresets, pricingCop, roleTemplates, applyPublicMetadata } = usePublicCatalogLoader();

  const tokenRef = useRef(token);
  tokenRef.current = token;

  const setPublicView = useCallback((v: PublicViewMode) => {
    setPublicViewState(v);
    writeStoredNav('pk_pub_view', v);
  }, []);

  const clearLocalSession = useCallback(() => {
    clearLocalSessionStorage();
    setToken('');
    setHasSession(false);
    setIsBootstrapping(false);
    setRole('cliente');
    setUsername('');
    setUserProfile(null);
    setTenant(null);
    setCompanyTenant(null);
    setTenantsList([]);
    onSessionCleared();
    setPublicView('landing');
  }, [onSessionCleared, setPublicView]);

  const transport = useMemo(
    () =>
      createBaseHttpTransport({
        getToken: () => tokenRef.current,
        onTokenUpdate: (next) => setToken(next),
        onUnauthorized: clearLocalSession,
        onError: toast,
      }),
    [clearLocalSession, toast]
  );

  const refreshBootstrap = useCallback(async () => {
    if (!token && !hasSession) {
      setIsBootstrapping(false);
      return;
    }
    try {
      const data = await fetchBootstrapData(transport);
      const nextCatalog = data.catalog || [];
      const nextTenant = data.tenant || null;
      applyPublicMetadata(data);
      setTenant(nextTenant);
      setCompanyTenant(data.companyTenant || nextTenant);
      setTenantsList(data.tenants || []);
      if (data.userProfile) {
        setUserProfile(data.userProfile);
        if (!data.userProfile.isCompanyAdmin && data.userRole !== 'superadmin') onNonAdminRedirect();
      }
      if (data.userRole) setRole(data.userRole);
      if (data.username) setUsername(data.username);
      persistRoleAndUsername(data.userRole, data.username);
      onCatalogLoaded(nextCatalog, nextTenant);
    } catch {
      // Handled by transport
    } finally {
      setIsBootstrapping(false);
    }
  }, [applyPublicMetadata, hasSession, onCatalogLoaded, onNonAdminRedirect, token, transport]);

  useEffect(() => {
    if (token || hasSession) void refreshBootstrap();
  }, [token, hasSession, refreshBootstrap]);

  const loginWithToken = useCallback(
    (tok: string, r: string, u: string, ten: TenantSummary | null, extra?: LoginExtraOptions) => {
      const resolvedPlane = extra?.plane || (r === 'superadmin' || r === 'platform_staff' ? 'platform' : 'tenant');
      writeLocalFlag('pk_jwt', '');
      writeLocalFlag('pk_has_session', '1');
      writeLocalFlag('pk_role', r);
      writeLocalFlag('pk_user', u);
      writeLocalFlag('pk_plane', resolvedPlane);
      setToken(tok);
      setHasSession(true);
      setIsBootstrapping(false);
      setRole(r);
      setUsername(u);
      setTenant(ten);
      setCompanyTenant(extra?.companyTenant || ten);
      setUserProfile({
        plane: resolvedPlane,
        userId: '',
        username: u,
        fullName: extra?.fullName || u,
        internalRole: extra?.internalRole || (r === 'superadmin' ? 'superadmin' : 'admin_empresa'),
        isCompanyAdmin: extra?.isCompanyAdmin ?? true,
        isDemo: Boolean(extra?.isDemo || ten?.isDemo),
        platformRole: extra?.platformRole,
        platformPermissions: extra?.platformPermissions,
        allowedTenants: extra?.allowedTenants,
        requireDataReason: extra?.requireDataReason,
        impersonating: false,
      });
      onEnterWorkstation('home');
      setPublicView('app');
    },
    [onEnterWorkstation, setPublicView]
  );

  const { startDemoSession, impersonateTenant, stopImpersonation, logout } = useSessionActions({
    transport, catalog, toast, loginWithToken, setToken, setHasSession,
    setRole, setUsername, setTenant, setCompanyTenant, setUserProfile,
    onEnterWorkstation, onCatalogLoaded, clearLocalSession,
  });

  const plane =
    userProfile?.plane ||
    readLocalFlag('pk_plane') ||
    (role === 'superadmin' || role === 'platform_staff' ? 'platform' : 'tenant');
  const platformRole = userProfile?.platformRole || (role === 'superadmin' ? 'superadmin' : '');
  const platformPermissions = useMemo(
    () => userProfile?.platformPermissions || (role === 'superadmin' ? ['*'] : []),
    [role, userProfile?.platformPermissions]
  );
  const hasPlatformPermission = useCallback(
    (perm: string) => !perm || platformPermissions.includes('*') || platformPermissions.includes(perm),
    [platformPermissions]
  );

  const sessionValue = useMemo<SessionContextValue>(
    () => ({
      token, plane, role, username, userProfile, platformRole, platformPermissions,
      requireDataReason: Boolean(userProfile?.requireDataReason),
      impersonating: Boolean(userProfile?.impersonating),
      impersonationMode: userProfile?.impersonationMode || '',
      impersonationReason: userProfile?.impersonationReason || '',
      hasPlatformPermission,
      isCompanyAdmin: Boolean(role === 'superadmin' || userProfile?.isCompanyAdmin),
      isDemo: Boolean(userProfile?.isDemo || tenant?.isDemo),
      isBootstrapping, publicView, setPublicView, tenant, companyTenant, tenantsList,
      businessPresets, pricingCop, roleTemplates, loginWithToken, startDemoSession,
      impersonateTenant, stopImpersonation, logout, refreshBootstrap, ...transport,
    }),
    [
      token, plane, role, username, userProfile, platformRole, platformPermissions,
      hasPlatformPermission, isBootstrapping, publicView, setPublicView, tenant,
      companyTenant, tenantsList, businessPresets, pricingCop, roleTemplates,
      loginWithToken, startDemoSession, impersonateTenant, stopImpersonation,
      logout, refreshBootstrap, transport,
    ]
  );

  return { sessionValue, catalog };
}
