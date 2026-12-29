import React, { useCallback, useMemo, useRef, useState } from 'react';
import type {
  LicenseContextValue,
  NavigationContextValue,
  ToastContextValue,
} from '../../domain/contracts';
import {
  checkFeatureActive,
  checkModuleActive,
  checkServiceActive,
  checkSubmoduleActive,
  resolveCapabilityProvider,
} from '../../domain/licensingRules';
import type { CapabilityKey, ServiceManifest } from '../../domain/manifest';
import type { TenantSummary } from '../../domain/tenant';
import { CapabilityModalHost } from './CapabilityModalHost';
import { LicenseContext, NavigationContext, SessionContext, ToastContext } from './Contexts';
import { useCapabilityModals } from './useCapabilityModals';
import { useNavigationState } from './useNavigationState';
import { useSessionState } from './useSessionState';

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toastMsg, setToastMsg] = useState<string>('');
  const toastTimerRef = useRef<number | null>(null);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  const navActionsRef = useRef<{
    applyCatalogSelection: (c: readonly ServiceManifest[], t: TenantSummary | null) => void;
    resetNavigation: () => void;
    setWorkstationView: (v: 'home' | 'service') => void;
    redirectNonAdminView: () => void;
    clearIncomingPayload: () => void;
    resetModals: () => void;
  }>({
    applyCatalogSelection: () => {},
    resetNavigation: () => {},
    setWorkstationView: () => {},
    redirectNonAdminView: () => {},
    clearIncomingPayload: () => {},
    resetModals: () => {},
  });

  const handleSessionCleared = useCallback(() => {
    navActionsRef.current.resetNavigation();
    navActionsRef.current.resetModals();
  }, []);

  const handleCatalogLoaded = useCallback((nextCatalog: ServiceManifest[], nextTenant: TenantSummary | null) => {
    navActionsRef.current.applyCatalogSelection(nextCatalog, nextTenant);
  }, []);

  const handleEnterWorkstation = useCallback((view: 'home' | 'service') => {
    navActionsRef.current.setWorkstationView(view);
    navActionsRef.current.clearIncomingPayload();
    navActionsRef.current.resetModals();
  }, []);

  const handleNonAdminRedirect = useCallback(() => {
    navActionsRef.current.redirectNonAdminView();
  }, []);

  const { sessionValue, catalog } = useSessionState({
    toast,
    onSessionCleared: handleSessionCleared,
    onCatalogLoaded: handleCatalogLoaded,
    onEnterWorkstation: handleEnterWorkstation,
    onNonAdminRedirect: handleNonAdminRedirect,
  });

  const nav = useNavigationState(catalog, sessionValue.tenant);
  const modals = useCapabilityModals(catalog, sessionValue.tenant, toast);

  navActionsRef.current = {
    applyCatalogSelection: nav.applyCatalogSelection,
    resetNavigation: nav.resetNavigation,
    setWorkstationView: nav.setWorkstationView,
    redirectNonAdminView: nav.redirectNonAdminView,
    clearIncomingPayload: nav.clearIncomingPayload,
    resetModals: modals.resetModals,
  };

  const tenant = sessionValue.tenant;
  const hasService = useCallback((k: string) => checkServiceActive(tenant, k), [tenant]);
  const hasModule = useCallback((k: string) => checkModuleActive(tenant, k), [tenant]);
  const hasSubmodule = useCallback(
    (reqMod: string, subKey: string) => checkSubmoduleActive(tenant, reqMod, subKey),
    [tenant]
  );
  const hasFeature = useCallback(
    (reqMod: string, featKey: string) => checkFeatureActive(tenant, reqMod, featKey),
    [tenant]
  );
  const hasCapability = useCallback(
    (cap: CapabilityKey) => Boolean(resolveCapabilityProvider(catalog, tenant, cap)),
    [catalog, tenant]
  );
  const hasPrintCapability = useMemo(
    () => Boolean(resolveCapabilityProvider(catalog, tenant, 'document_print')),
    [catalog, tenant]
  );

  const licenseValue = useMemo<LicenseContextValue>(
    () => ({
      catalog,
      hasService,
      hasModule,
      hasSubmodule,
      hasFeature,
      hasCapability,
      hasPrintCapability,
    }),
    [catalog, hasService, hasModule, hasSubmodule, hasFeature, hasCapability, hasPrintCapability]
  );

  const navigationValue = useMemo<NavigationContextValue>(
    () => ({
      workstationView: nav.workstationView,
      setWorkstationView: nav.setWorkstationView,
      activeServiceKey: nav.activeServiceKey,
      setActiveServiceKey: nav.setActiveServiceKey,
      activeModuleKey: nav.activeModuleKey,
      setActiveModuleKey: nav.setActiveModuleKey,
      activeSubmoduleKey: nav.activeSubmoduleKey,
      setActiveSubmoduleKey: nav.setActiveSubmoduleKey,
      roleViewFilter: nav.roleViewFilter,
      setRoleViewFilter: nav.setRoleViewFilter,
      navigateTo: nav.navigateTo,
      incomingPayload: nav.incomingPayload,
      clearIncomingPayload: nav.clearIncomingPayload,
      openHtmlPrintWindow: modals.openHtmlPrintWindow,
      openCapabilityModal: modals.openCapabilityModal,
      requestPrintDocument: modals.requestPrintDocument,
    }),
    [nav, modals]
  );

  const toastValue = useMemo<ToastContextValue>(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={toastValue}>
      <SessionContext.Provider value={sessionValue}>
        <LicenseContext.Provider value={licenseValue}>
          <NavigationContext.Provider value={navigationValue}>
            {children}
            {toastMsg && (
              <div className="pk-toast" role="status" aria-live="polite">
                {toastMsg}
              </div>
            )}
            <CapabilityModalHost
              activeModals={modals.activeModals}
              onCloseModal={modals.closeCapabilityModal}
              htmlPreview={modals.htmlPreview}
              onCloseHtmlPreview={modals.closeHtmlPreview}
            />
          </NavigationContext.Provider>
        </LicenseContext.Provider>
      </SessionContext.Provider>
    </ToastContext.Provider>
  );
};
