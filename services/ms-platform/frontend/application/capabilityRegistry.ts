import type * as React from 'react';
import type { CapabilityModalProps } from '../domain/contracts';
import type { CapabilityKey, ServiceManifest } from '../domain/manifest';

export type CapabilityComponentMap = Record<string, React.ComponentType<CapabilityModalProps>>;

export interface RemoteServiceModule {
  readonly default?: React.ComponentType;
  readonly capabilities?: CapabilityComponentMap;
}

const moduleCache = new Map<string, Promise<RemoteServiceModule>>();

function buildBundleUrl(provider: ServiceManifest): string {
  const base = provider.uiBundlePath || `${provider.apiPrefix}/ui.js`;
  const stamp = provider.bundleHash ? encodeURIComponent(provider.bundleHash) : 'live';
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}v=${stamp}`;
}

export async function loadCapabilityComponent(
  provider: ServiceManifest,
  capabilityKey: CapabilityKey
): Promise<React.ComponentType<CapabilityModalProps> | null> {
  const cacheKey = `${provider.serviceKey}:${provider.bundleHash || 'live'}`;
  let pending = moduleCache.get(cacheKey);
  if (!pending) {
    const url = buildBundleUrl(provider);
    pending = (import(/* @vite-ignore */ url) as Promise<RemoteServiceModule>).catch((err) => {
      moduleCache.delete(cacheKey);
      throw err;
    });
    moduleCache.set(cacheKey, pending);
  }
  const mod = await pending;
  const cmp = mod?.capabilities?.[capabilityKey];
  return typeof cmp === 'function' ? cmp : null;
}

export function clearCapabilityModuleCache(): void {
  moduleCache.clear();
}
