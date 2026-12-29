import type * as React from 'react';
import type { ServiceManifest } from '@platform/ui-sdk';
import type { CoreShellRepository } from '../domain/ports';

const remoteComponentCache = new Map<string, React.ComponentType>();

async function verifyBundleHashIfApplicable(source: string, expectedPrefix: string): Promise<void> {
  if (!/^[0-9a-f]{12,}$/i.test(expectedPrefix)) return;
  if (typeof crypto === 'undefined' || !crypto.subtle) return;
  const bytes = new TextEncoder().encode(source);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  if (!hex.startsWith(expectedPrefix.toLowerCase())) {
    throw new Error('Integridad del paquete UI remoto rechazada (SHA-256 no coincide con el manifiesto).');
  }
}

export function buildRemoteCacheKey(svc: ServiceManifest): string {
  const version = svc.bundleHash || 'rev-1';
  return `${svc.serviceKey}:${svc.uiBundlePath}:${version}`;
}

export function getCachedRemoteComponent(svc: ServiceManifest): React.ComponentType | null {
  return remoteComponentCache.get(buildRemoteCacheKey(svc)) || null;
}

export function invalidateRemoteComponent(svc: ServiceManifest): void {
  remoteComponentCache.delete(buildRemoteCacheKey(svc));
}

export function clearRemoteBundleCache(): void {
  remoteComponentCache.clear();
}

export async function loadRemoteServiceComponent(
  coreRepo: CoreShellRepository,
  svc: ServiceManifest,
  attempt: number
): Promise<React.ComponentType> {
  const version = svc.bundleHash || 'rev-1';
  const cacheKey = buildRemoteCacheKey(svc);
  if (attempt === 0 && remoteComponentCache.has(cacheKey)) {
    return remoteComponentCache.get(cacheKey)!;
  }

  const sep = svc.uiBundlePath.includes('?') ? '&' : '?';
  const moduleUrl = `${svc.uiBundlePath}${sep}v=${encodeURIComponent(version)}${attempt > 0 ? `&r=${attempt}` : ''}`;

  const jsSource = await coreRepo.fetchRemoteBundleSource(moduleUrl);
  await verifyBundleHashIfApplicable(jsSource, version);

  let mod: { default?: React.ComponentType } | null = null;
  const blobUrl = URL.createObjectURL(new Blob([jsSource], { type: 'text/javascript' }));
  try {
    mod = (await import(/* @vite-ignore */ blobUrl)) as { default?: React.ComponentType };
  } finally {
    URL.revokeObjectURL(blobUrl);
  }

  const Comp = mod?.default;
  if (!Comp) {
    throw new Error(`El paquete UI de ${svc.displayName} no exporta una vista principal válida.`);
  }
  remoteComponentCache.set(cacheKey, Comp);
  return Comp;
}
