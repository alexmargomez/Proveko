import type { BrandingConfig, RenderedPrintDocument } from '../domain/models';
import type { ImpresionesRepository } from '../domain/ports';
import { normalizeDefaultFormat, sanitizePreviewColor } from '../domain/rules';

export interface ImpresionesActions {
  readonly loadBranding: () => Promise<BrandingConfig | null>;
  readonly saveBranding: (form: BrandingConfig) => Promise<BrandingConfig>;
  readonly renderDocument: (
    payload: Record<string, unknown>,
    layoutVariant: string
  ) => Promise<RenderedPrintDocument>;
}

export function createImpresionesActions(repository: ImpresionesRepository): ImpresionesActions {
  return {
    async loadBranding() {
      return repository.getBranding();
    },

    async saveBranding(form) {
      const sanitized: BrandingConfig = {
        ...form,
        primaryColor: sanitizePreviewColor(form.primaryColor),
        defaultFormat: normalizeDefaultFormat(form.defaultFormat),
      };
      const saved = await repository.saveBranding(sanitized);
      if (!saved) {
        return sanitized;
      }
      return {
        ...sanitized,
        ...saved,
        primaryColor: sanitizePreviewColor(saved.primaryColor),
        defaultFormat: normalizeDefaultFormat(saved.defaultFormat),
      };
    },

    async renderDocument(payload, layoutVariant) {
      return repository.renderDocument({
        ...payload,
        layout_variant: layoutVariant,
        layoutVariant,
      });
    },
  };
}
