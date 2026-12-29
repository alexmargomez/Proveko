import type { BrandingConfig, RenderedPrintDocument } from './models';

export interface ImpresionesRepository {
  readonly getBranding: () => Promise<BrandingConfig | null>;
  readonly saveBranding: (payload: BrandingConfig) => Promise<BrandingConfig | null>;
  readonly renderDocument: (payload: Record<string, unknown>) => Promise<RenderedPrintDocument>;
}
