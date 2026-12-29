import { useCallback, useEffect, useState } from 'react';
import type { HttpTransport } from '../../domain/contracts';
import type { ServiceManifest } from '../../domain/manifest';
import type {
  BusinessPresetSpec,
  PricingMatrixCOP,
  RoleTemplateSpec,
  TenantSummary,
  UserProfileSummary,
} from '../../domain/tenant';
import { writeLocalFlag } from '../../infrastructure/storageAdapter';

export interface BootstrapPayload {
  readonly catalog: ServiceManifest[];
  readonly tenant: TenantSummary;
  readonly companyTenant?: TenantSummary;
  readonly tenants?: TenantSummary[];
  readonly userRole?: string;
  readonly username?: string;
  readonly userProfile?: UserProfileSummary;
  readonly presets?: BusinessPresetSpec[];
  readonly pricing?: PricingMatrixCOP;
  readonly roleTemplates?: RoleTemplateSpec[];
}

export function usePublicCatalogLoader() {
  const [catalog, setCatalog] = useState<ServiceManifest[]>([]);
  const [businessPresets, setBusinessPresets] = useState<BusinessPresetSpec[]>([]);
  const [pricingCop, setPricingCop] = useState<PricingMatrixCOP | null>(null);
  const [roleTemplates, setRoleTemplates] = useState<RoleTemplateSpec[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/core/public-catalog', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.catalog) && data.catalog.length > 0) {
          setCatalog((prev) => (prev.length > 0 ? prev : data.catalog));
        }
        if (Array.isArray(data.presets)) setBusinessPresets(data.presets);
        if (data.pricing) setPricingCop(data.pricing);
        if (Array.isArray(data.roleTemplates)) setRoleTemplates(data.roleTemplates);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const applyPublicMetadata = useCallback((data: BootstrapPayload) => {
    setCatalog(data.catalog || []);
    if (Array.isArray(data.presets)) setBusinessPresets(data.presets);
    if (data.pricing) setPricingCop(data.pricing);
    if (Array.isArray(data.roleTemplates)) setRoleTemplates(data.roleTemplates);
  }, []);

  return { catalog, businessPresets, pricingCop, roleTemplates, applyPublicMetadata };
}

export function persistRoleAndUsername(userRole?: string, username?: string): void {
  if (userRole) writeLocalFlag('pk_role', userRole);
  if (username) writeLocalFlag('pk_user', username);
}

export async function fetchBootstrapData(transport: HttpTransport): Promise<BootstrapPayload> {
  return transport.apiGet<BootstrapPayload>('/api/v1/core/bootstrap');
}
