import React, { createContext, useContext, useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import type { CoreShellRepository, PlatformAdminRepository } from '../../domain/ports';
import { createPlatformAdminRepository } from '../../infrastructure/adminTenantsHttpAdapter';
import { createCoreShellRepository } from '../../infrastructure/coreHttpRepository';

export interface ShellServicesValue {
  readonly coreRepo: CoreShellRepository;
  readonly adminRepo: PlatformAdminRepository;
}

const ShellServicesContext = createContext<ShellServicesValue | null>(null);

export const ShellServicesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { apiGet, apiGetText, apiPost, apiPut, apiDelete } = useSession();

  const value = useMemo<ShellServicesValue>(() => {
    const transport = { apiGet, apiGetText, apiPost, apiPut, apiDelete };
    return {
      coreRepo: createCoreShellRepository(transport),
      adminRepo: createPlatformAdminRepository(transport),
    };
  }, [apiGet, apiGetText, apiPost, apiPut, apiDelete]);

  return <ShellServicesContext.Provider value={value}>{children}</ShellServicesContext.Provider>;
};

export function useShellServices(): ShellServicesValue {
  const ctx = useContext(ShellServicesContext);
  if (!ctx) throw new Error('useShellServices debe utilizarse dentro de <ShellServicesProvider>');
  return ctx;
}
