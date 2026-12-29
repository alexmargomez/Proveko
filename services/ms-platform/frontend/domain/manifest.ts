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
  readonly capabilities?: readonly CapabilityKey[];
  readonly category: string;
  readonly summary: string;
  readonly modules: readonly ModuleManifest[];
  readonly submodules?: readonly SubmoduleManifest[];
  readonly features?: readonly FeatureManifest[];
}
