import { createScopedTransport, HttpTransport } from '@platform/ui-sdk';
import {
  CreateProductInput,
  CreateSupplyRequestInput,
  CreateWarehouseInput,
  RestockProductInput,
  TransferProductInput,
} from '../domain/models';
import { InventarioRepository } from '../domain/ports';
import {
  CreateWarehouseDto,
  InventoryAllDto,
  LookupsDto,
  mapInventoryAllResponse,
  mapLookupsResponse,
  mapWarehouseDto,
} from './mappers';

export function createHttpInventarioRepository(baseTransport: HttpTransport): InventarioRepository {
  const scoped = createScopedTransport(baseTransport, '/api/v1/inventario');

  return {
    async getAll() {
      const dto = await scoped.apiGet<InventoryAllDto>('/all');
      return mapInventoryAllResponse(dto);
    },

    async getLookups() {
      const dto = await scoped.apiGet<LookupsDto>('/lookups');
      return mapLookupsResponse(dto);
    },

    async createProduct(input: CreateProductInput) {
      await scoped.apiPost('/products', input);
    },

    async adjustProductDelta(productId: string, delta: number) {
      await scoped.apiPost(`/products/${encodeURIComponent(productId)}/delta`, { delta });
    },

    async createWarehouse(input: CreateWarehouseInput) {
      const res = await scoped.apiPost<CreateWarehouseDto>('/warehouses', input);
      return res?.warehouse?.id ? mapWarehouseDto(res.warehouse) : null;
    },

    async restockProduct(productId: string, input: RestockProductInput) {
      await scoped.apiPost(`/products/${encodeURIComponent(productId)}/restock`, input);
    },

    async transferProduct(productId: string, input: TransferProductInput) {
      await scoped.apiPost(`/products/${encodeURIComponent(productId)}/transfer`, input);
    },

    async deleteProduct(productId: string) {
      await scoped.apiDelete(`/products/${encodeURIComponent(productId)}`);
    },

    async createSupplyRequest(input: CreateSupplyRequestInput) {
      await scoped.apiPost('/requests', input);
    },
  };
}
