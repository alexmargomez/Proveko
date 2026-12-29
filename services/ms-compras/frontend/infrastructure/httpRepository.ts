import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type {
  ComprasLookups,
  ComprasSnapshot,
  CreateOrderInput,
  CreateSupplierInput,
  Supplier,
} from '../domain/models';
import type { ComprasRepository } from '../domain/ports';
import {
  mapComprasLookups,
  mapComprasSnapshot,
  mapSupplier,
  type RawComprasAllDto,
  type RawComprasLookupsDto,
  type RawSupplierDto,
} from './mappers';

const COMPRAS_API_PREFIX = '/api/v1/compras';

interface CreateSupplierResponseDto {
  ok?: boolean;
  supplier?: RawSupplierDto;
}

export const createHttpComprasRepository = (baseTransport: HttpTransport): ComprasRepository => {
  const scoped = createScopedTransport(baseTransport, COMPRAS_API_PREFIX);

  return {
    async fetchAll(): Promise<ComprasSnapshot> {
      const data = await scoped.apiGet<RawComprasAllDto>('/all');
      return mapComprasSnapshot(data || {});
    },

    async fetchLookups(): Promise<ComprasLookups> {
      const data = await scoped.apiGet<RawComprasLookupsDto>('/lookups');
      return mapComprasLookups(data || {});
    },

    async createSupplier(input: CreateSupplierInput): Promise<Supplier | null> {
      const resp = await scoped.apiPost<CreateSupplierResponseDto>('/suppliers', input);
      return resp?.supplier ? mapSupplier(resp.supplier) : null;
    },

    async deleteSupplier(supplierId: string): Promise<void> {
      await scoped.apiDelete(`/suppliers/${encodeURIComponent(supplierId)}`);
    },

    async createOrder(input: CreateOrderInput): Promise<void> {
      await scoped.apiPost('/orders', input);
    },
  };
};
