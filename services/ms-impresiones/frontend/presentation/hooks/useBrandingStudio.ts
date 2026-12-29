import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAsyncAction, useNavigation, useToast } from '@platform/ui-sdk';
import type { ImpresionesActions } from '../../application/actions';
import type { BrandingConfig, CanvasPreviewVariant, PrintFormatVariant } from '../../domain/models';
import {
  DEFAULT_BRANDING,
  buildSamplePrintPayload,
  isPrintFormatVariant,
  normalizeCanvasVariant,
  normalizeDefaultFormat,
  resolvePreviewDisplayData,
} from '../../domain/rules';

export function useBrandingStudio(actions: ImpresionesActions) {
  const { requestPrintDocument } = useNavigation();
  const { toast } = useToast();
  const [form, setForm] = useState<BrandingConfig>(DEFAULT_BRANDING);
  const [canvasVariant, setCanvasVariant] = useState<CanvasPreviewVariant>('carta_membrete');
  const { busy: saving, run: runSave } = useAsyncAction();
  const { busy: previewing, run: runPreview } = useAsyncAction();

  const loadBranding = useCallback(async () => {
    try {
      const branding = await actions.loadBranding();
      if (branding) {
        setForm(branding);
        setCanvasVariant(branding.defaultFormat);
      }
    } catch {
      // Keep default branding values when initial fetch is unavailable.
    }
  }, [actions]);

  useEffect(() => {
    void loadBranding();
  }, [loadBranding]);

  const updateField = useCallback(<K extends keyof BrandingConfig>(key: K, value: BrandingConfig[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleSelectCanvasVariant = useCallback(
    (key: string) => {
      const next = normalizeCanvasVariant(key);
      setCanvasVariant(next);
      if (isPrintFormatVariant(next)) {
        updateField('defaultFormat', next);
      }
    },
    [updateField]
  );

  const handleSelectDefaultFormat = useCallback(
    (val: string) => {
      const normalized: PrintFormatVariant = normalizeDefaultFormat(val);
      updateField('defaultFormat', normalized);
      setCanvasVariant(normalized);
    },
    [updateField]
  );

  const handleSave = useCallback(
    async (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      await runSave(async () => {
        const saved = await actions.saveBranding(form);
        setForm(saved);
        toast('Membrete empresarial actualizado correctamente');
      });
    },
    [actions, form, runSave, toast]
  );

  const handleSamplePrint = useCallback(
    async (overrideVariant?: string) => {
      await runPreview(async () => {
        const chosenVariant = overrideVariant || canvasVariant || form.defaultFormat;
        const samplePayload = buildSamplePrintPayload(chosenVariant);
        await requestPrintDocument(samplePayload);
      });
    },
    [canvasVariant, form.defaultFormat, requestPrintDocument, runPreview]
  );

  const previewData = useMemo(
    () => resolvePreviewDisplayData(form, canvasVariant),
    [form, canvasVariant]
  );

  return {
    form,
    canvasVariant,
    saving,
    previewing,
    previewData,
    updateField,
    handleSelectCanvasVariant,
    handleSelectDefaultFormat,
    handleSave,
    handleSamplePrint,
  };
}
