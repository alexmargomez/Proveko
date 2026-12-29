import type * as React from 'react';
import { useCallback, useState } from 'react';
import { loadCapabilityComponent } from '../../application/capabilityRegistry';
import type { CapabilityModalProps } from '../../domain/contracts';
import { resolveCapabilityProvider } from '../../domain/licensingRules';
import type { CapabilityKey, ServiceManifest } from '../../domain/manifest';
import type { TenantSummary } from '../../domain/tenant';

export interface ActiveCapabilityModal {
  readonly id: string;
  readonly capabilityKey: CapabilityKey;
  readonly apiPrefix: string;
  readonly payload: Record<string, unknown>;
  readonly Component: React.ComponentType<CapabilityModalProps>;
}

export interface HtmlPreviewState {
  readonly html: string;
  readonly title: string;
}

export function useCapabilityModals(
  catalog: readonly ServiceManifest[],
  tenant: TenantSummary | null,
  toast: (msg: string) => void
) {
  const [activeModals, setActiveModals] = useState<readonly ActiveCapabilityModal[]>([]);
  const [htmlPreview, setHtmlPreview] = useState<HtmlPreviewState | null>(null);

  const openCapabilityModal = useCallback(
    async (capabilityKey: CapabilityKey, payload: Record<string, unknown>) => {
      const provider = resolveCapabilityProvider(catalog, tenant, capabilityKey);
      if (!provider) {
        toast('La capacidad solicitada no está habilitada para esta empresa.');
        return;
      }
      try {
        const Component = await loadCapabilityComponent(provider, capabilityKey);
        if (!Component) {
          toast(`El servicio ${provider.displayName} no exporta el componente de capacidad "${capabilityKey}".`);
          return;
        }
        const id = `${capabilityKey}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
        setActiveModals((prev) => [
          ...prev,
          { id, capabilityKey, apiPrefix: provider.apiPrefix, payload, Component },
        ]);
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible abrir el módulo remoto solicitado.');
      }
    },
    [catalog, tenant, toast]
  );

  const closeCapabilityModal = useCallback((id: string) => {
    setActiveModals((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const openHtmlPrintWindow = useCallback((html: string, title = 'Vista previa de documento') => {
    setHtmlPreview({ html, title });
  }, []);

  const closeHtmlPreview = useCallback(() => setHtmlPreview(null), []);

  const requestPrintDocument = useCallback(
    async (payload: Record<string, unknown>) => {
      await openCapabilityModal('document_print', payload);
    },
    [openCapabilityModal]
  );

  const resetModals = useCallback(() => {
    setActiveModals([]);
    setHtmlPreview(null);
  }, []);

  return {
    activeModals,
    htmlPreview,
    openCapabilityModal,
    closeCapabilityModal,
    openHtmlPrintWindow,
    closeHtmlPreview,
    requestPrintDocument,
    resetModals,
  };
}
