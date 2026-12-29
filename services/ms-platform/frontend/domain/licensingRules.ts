import type { CapabilityKey, ServiceManifest } from './manifest';
import type { TenantSummary } from './tenant';

export function checkServiceActive(tenant: TenantSummary | null, serviceKey: string): boolean {
  return Boolean(tenant && tenant.activeServices.includes(serviceKey));
}

export function checkModuleActive(tenant: TenantSummary | null, moduleKey: string): boolean {
  return Boolean(tenant && tenant.activeModules.includes(moduleKey));
}

export function checkSubmoduleActive(
  tenant: TenantSummary | null,
  requiredModule: string,
  submoduleKey: string
): boolean {
  if (!tenant) return false;
  if (requiredModule && !tenant.activeModules.includes(requiredModule)) return false;
  if (!tenant.activeSubmodules) return true;
  return tenant.activeSubmodules.includes(submoduleKey);
}

export function checkFeatureActive(
  tenant: TenantSummary | null,
  requiredModule: string,
  featureKey: string
): boolean {
  if (!tenant) return false;
  if (requiredModule && !tenant.activeModules.includes(requiredModule)) return false;
  return tenant.activeFeatures.includes(featureKey);
}

export function resolveCapabilityProvider(
  catalog: readonly ServiceManifest[],
  tenant: TenantSummary | null,
  capabilityKey: CapabilityKey
): ServiceManifest | null {
  if (!tenant || !capabilityKey) return null;
  for (const svc of catalog) {
    if (!svc.capabilities || !svc.capabilities.includes(capabilityKey)) continue;
    if (tenant.activeServices.includes(svc.serviceKey)) {
      return svc;
    }
  }
  return null;
}
