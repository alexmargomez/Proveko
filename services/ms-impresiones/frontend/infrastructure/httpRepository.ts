import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type { ImpresionesRepository } from '../domain/ports';
import {
  mapBrandingResponseDto,
  mapRenderResponseDto,
  type BrandingResponseDto,
  type RenderJsonResponseDto,
} from './mappers';

const IMPRESIONES_API_PREFIX = '/api/v1/impresiones';

export function createHttpImpresionesRepository(
  baseTransport: HttpTransport,
  customPrefix = IMPRESIONES_API_PREFIX
): ImpresionesRepository {
  const effectivePrefix = customPrefix.trim() || IMPRESIONES_API_PREFIX;
  const http = createScopedTransport(baseTransport, effectivePrefix);

  return {
    async getBranding() {
      const dto = await http.apiGet<BrandingResponseDto>('/branding');
      return mapBrandingResponseDto(dto);
    },

    async saveBranding(payload) {
      const dto = await http.apiPut<BrandingResponseDto>('/branding', payload);
      return mapBrandingResponseDto(dto);
    },

    async renderDocument(payload) {
      const dto = await http.apiPost<RenderJsonResponseDto>('/render', payload);
      return mapRenderResponseDto(dto);
    },
  };
}
