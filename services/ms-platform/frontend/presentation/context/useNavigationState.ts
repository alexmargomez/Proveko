import { useCallback, useEffect, useRef, useState } from 'react';
import type { WorkstationViewMode } from '../../domain/contracts';
import type { ServiceManifest } from '../../domain/manifest';
import type { TenantSummary } from '../../domain/tenant';
import { readStoredNav, writeStoredNav } from '../../infrastructure/storageAdapter';

export function useNavigationState(catalog: readonly ServiceManifest[], tenant: TenantSummary | null) {
  const [workstationView, setWorkstationViewState] = useState<WorkstationViewMode>(() =>
    readStoredNav<WorkstationViewMode>('pk_ws_view', 'home')
  );
  const [activeServiceKey, setActiveServiceKeyState] = useState<string>(() =>
    readStoredNav<string>('pk_active_svc', '')
  );
  const [activeModuleKey, setActiveModuleKeyState] = useState<string>(() =>
    readStoredNav<string>('pk_active_mod', '')
  );
  const [activeSubmoduleKey, setActiveSubmoduleKey] = useState<string>('');
  const [roleViewFilter, setRoleViewFilter] = useState<string>('ALL');
  const [incomingPayload, setIncomingPayload] = useState<Record<string, unknown> | null>(null);

  const activeSvcRef = useRef(activeServiceKey);
  const activeModRef = useRef(activeModuleKey);
  activeSvcRef.current = activeServiceKey;
  activeModRef.current = activeModuleKey;

  const setWorkstationView = useCallback((v: WorkstationViewMode) => {
    setWorkstationViewState(v);
    writeStoredNav('pk_ws_view', v);
  }, []);

  const setActiveModuleKey = useCallback((k: string) => {
    setActiveModuleKeyState(k);
    writeStoredNav('pk_active_mod', k);
  }, []);

  const applyCatalogSelection = useCallback(
    (nextCatalog: readonly ServiceManifest[], nextTenant: TenantSummary | null) => {
      if (!nextTenant || nextCatalog.length === 0) return;
      const prevSvc = activeSvcRef.current;
      const prevMod = activeModRef.current;
      const valid = nextCatalog.find(
        (s) => s.serviceKey === prevSvc && nextTenant.activeServices.includes(s.serviceKey)
      );
      const chosen =
        valid || nextCatalog.find((s) => nextTenant.activeServices.includes(s.serviceKey)) || nextCatalog[0];
      if (!chosen) return;

      setActiveServiceKeyState(chosen.serviceKey);
      writeStoredNav('pk_active_svc', chosen.serviceKey);

      if (chosen.modules.length > 0) {
        const keepMod = chosen.modules.find(
          (m) => m.moduleKey === prevMod && nextTenant.activeModules.includes(m.moduleKey)
        );
        const firstEnabled =
          keepMod ||
          chosen.modules.find((m) => nextTenant.activeModules.includes(m.moduleKey)) ||
          chosen.modules[0];
        setActiveModuleKeyState(firstEnabled.moduleKey);
        writeStoredNav('pk_active_mod', firstEnabled.moduleKey);
      }
    },
    []
  );

  const setActiveServiceKey = useCallback(
    (key: string) => {
      setWorkstationView('service');
      setActiveServiceKeyState(key);
      writeStoredNav('pk_active_svc', key);
      const svc = catalog.find((s) => s.serviceKey === key);
      if (svc && svc.modules.length > 0) {
        const activeMod =
          svc.modules.find((m) => tenant && tenant.activeModules.includes(m.moduleKey)) || svc.modules[0];
        setActiveModuleKey(activeMod.moduleKey);
      }
    },
    [catalog, setActiveModuleKey, setWorkstationView, tenant]
  );

  useEffect(() => {
    const svc = catalog.find((s) => s.serviceKey === activeServiceKey);
    const modSubmodules = (svc?.submodules || []).filter(
      (sm) =>
        sm.dependsOnModule === activeModuleKey &&
        (!tenant?.activeSubmodules || tenant.activeSubmodules.includes(sm.submoduleKey))
    );
    if (modSubmodules.length === 0) {
      setActiveSubmoduleKey('');
      return;
    }
    setActiveSubmoduleKey((prev) =>
      modSubmodules.some((sm) => sm.submoduleKey === prev) ? prev : modSubmodules[0].submoduleKey
    );
  }, [activeServiceKey, activeModuleKey, catalog, tenant]);

  const navigateTo = useCallback(
    (serviceKey: string, moduleKey?: string, payload?: Record<string, unknown>) => {
      setIncomingPayload(payload || null);
      setWorkstationView('service');
      setActiveServiceKeyState(serviceKey);
      writeStoredNav('pk_active_svc', serviceKey);
      if (moduleKey && (!tenant || tenant.activeModules.includes(moduleKey))) {
        setActiveModuleKey(moduleKey);
      } else {
        const svc = catalog.find((s) => s.serviceKey === serviceKey);
        if (svc && svc.modules.length > 0) {
          const activeMod =
            svc.modules.find((m) => tenant && tenant.activeModules.includes(m.moduleKey)) || svc.modules[0];
          setActiveModuleKey(activeMod.moduleKey);
        }
      }
    },
    [catalog, setActiveModuleKey, setWorkstationView, tenant]
  );

  const clearIncomingPayload = useCallback(() => setIncomingPayload(null), []);

  const resetNavigation = useCallback(() => {
    setActiveServiceKeyState('');
    setActiveModuleKeyState('');
    setActiveSubmoduleKey('');
    setRoleViewFilter('ALL');
    setWorkstationViewState('home');
    setIncomingPayload(null);
  }, []);

  const redirectNonAdminView = useCallback(() => {
    setWorkstationViewState((cur) => (cur === 'users' || cur === 'activate-modules' ? 'home' : cur));
  }, []);

  return {
    workstationView,
    setWorkstationView,
    activeServiceKey,
    setActiveServiceKey,
    activeModuleKey,
    setActiveModuleKey,
    activeSubmoduleKey,
    setActiveSubmoduleKey,
    roleViewFilter,
    setRoleViewFilter,
    navigateTo,
    incomingPayload,
    clearIncomingPayload,
    applyCatalogSelection,
    resetNavigation,
    redirectNonAdminView,
  };
}
