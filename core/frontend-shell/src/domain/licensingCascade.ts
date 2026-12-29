import type { ServiceManifest } from '@platform/ui-sdk';

export interface LicensingDraft {
  readonly services: string[];
  readonly modules: string[];
  readonly submodules: string[];
  readonly features: string[];
}

export function cascadeToggleService(
  draft: LicensingDraft,
  catalog: readonly ServiceManifest[],
  serviceKey: string
): LicensingDraft {
  const svc = catalog.find((s) => s.serviceKey === serviceKey);
  if (!svc) return draft;
  const svcModKeys = svc.modules.map((m) => m.moduleKey);
  const svcSubKeys = (svc.submodules || []).map((sm) => sm.submoduleKey);
  const svcFeatKeys = (svc.features || []).map((f) => f.featureKey);

  if (draft.services.includes(serviceKey)) {
    return {
      services: draft.services.filter((k) => k !== serviceKey),
      modules: draft.modules.filter((k) => !svcModKeys.includes(k)),
      submodules: draft.submodules.filter((k) => !svcSubKeys.includes(k)),
      features: draft.features.filter((k) => !svcFeatKeys.includes(k)),
    };
  }
  return {
    services: [...draft.services, serviceKey],
    modules: Array.from(new Set([...draft.modules, ...svcModKeys])),
    submodules: Array.from(new Set([...draft.submodules, ...svcSubKeys])),
    features: Array.from(new Set([...draft.features, ...svcFeatKeys])),
  };
}

export function cascadeToggleModule(
  draft: LicensingDraft,
  catalog: readonly ServiceManifest[],
  serviceKey: string,
  moduleKey: string
): LicensingDraft {
  if (!draft.services.includes(serviceKey)) return draft;
  const svc = catalog.find((s) => s.serviceKey === serviceKey);
  const modSubKeys = (svc?.submodules || [])
    .filter((sm) => sm.dependsOnModule === moduleKey)
    .map((sm) => sm.submoduleKey);
  const dependentFeats = (svc?.features || [])
    .filter((f) => f.dependsOnModule === moduleKey || (f.dependsOnSubmodule && modSubKeys.includes(f.dependsOnSubmodule)))
    .map((f) => f.featureKey);

  if (draft.modules.includes(moduleKey)) {
    return {
      ...draft,
      modules: draft.modules.filter((m) => m !== moduleKey),
      submodules: draft.submodules.filter((sm) => !modSubKeys.includes(sm)),
      features: draft.features.filter((f) => !dependentFeats.includes(f)),
    };
  }
  return {
    ...draft,
    modules: [...draft.modules, moduleKey],
    submodules: Array.from(new Set([...draft.submodules, ...modSubKeys])),
    features: Array.from(new Set([...draft.features, ...dependentFeats])),
  };
}

export function cascadeToggleSubmodule(
  draft: LicensingDraft,
  catalog: readonly ServiceManifest[],
  serviceKey: string,
  dependsOnModule: string,
  submoduleKey: string
): LicensingDraft {
  if (!draft.services.includes(serviceKey) || (dependsOnModule && !draft.modules.includes(dependsOnModule))) {
    return draft;
  }
  const svc = catalog.find((s) => s.serviceKey === serviceKey);
  const dependentFeats = (svc?.features || [])
    .filter((f) => f.dependsOnSubmodule === submoduleKey)
    .map((f) => f.featureKey);

  if (draft.submodules.includes(submoduleKey)) {
    return {
      ...draft,
      submodules: draft.submodules.filter((sm) => sm !== submoduleKey),
      features: draft.features.filter((f) => !dependentFeats.includes(f)),
    };
  }
  return {
    ...draft,
    submodules: [...draft.submodules, submoduleKey],
    features: Array.from(new Set([...draft.features, ...dependentFeats])),
  };
}

export function cascadeToggleFeature(
  draft: LicensingDraft,
  serviceKey: string,
  dependsOnModule: string,
  dependsOnSubmodule: string | undefined,
  featureKey: string
): LicensingDraft {
  if (!draft.services.includes(serviceKey)) return draft;
  if (dependsOnModule && !draft.modules.includes(dependsOnModule)) return draft;
  if (dependsOnSubmodule && !draft.submodules.includes(dependsOnSubmodule)) return draft;
  return {
    ...draft,
    features: draft.features.includes(featureKey)
      ? draft.features.filter((f) => f !== featureKey)
      : [...draft.features, featureKey],
  };
}
