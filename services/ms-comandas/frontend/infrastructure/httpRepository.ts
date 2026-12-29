import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type {
  ComandasLookups,
  ComandasStateSnapshot,
  CreateOrderInput,
  DiningTable,
  MenuItem,
  MenuItemPayloadInput,
  OrderStage,
  TablePayloadInput,
  WaiterPayloadInput,
  WaiterRecord,
} from '../domain/models';
import type { ComandasRepository } from '../domain/ports';
import {
  mapComandasLookupsDto,
  mapComandasStateDto,
  mapMenuItemResponseDto,
  mapTableResponseDto,
  mapWaiterResponseDto,
  type ComandasLookupsDto,
  type ComandasStateDto,
  type MenuItemResponseDto,
  type TableResponseDto,
  type WaiterResponseDto,
} from './mappers';

const COMANDAS_API_PREFIX = '/api/v1/comandas';

export function createHttpComandasRepository(baseTransport: HttpTransport): ComandasRepository {
  const scoped = createScopedTransport(baseTransport, COMANDAS_API_PREFIX);

  return {
    async getState(): Promise<ComandasStateSnapshot> {
      const dto = await scoped.apiGet<ComandasStateDto>('/tables');
      return mapComandasStateDto(dto);
    },

    async getLookups(): Promise<ComandasLookups> {
      const dto = await scoped.apiGet<ComandasLookupsDto>('/lookups');
      return mapComandasLookupsDto(dto);
    },

    async createOrder(input: CreateOrderInput): Promise<DiningTable> {
      const dto = await scoped.apiPost<TableResponseDto>('/orders', input);
      return mapTableResponseDto(dto);
    },

    async advanceStage(tableId: string, stage: OrderStage): Promise<DiningTable> {
      const dto = await scoped.apiPost<TableResponseDto>(
        `/tables/${encodeURIComponent(tableId)}/stage`,
        { stage }
      );
      return mapTableResponseDto(dto);
    },

    async removeOrderItem(tableId: string, itemId: string): Promise<void> {
      await scoped.apiDelete(
        `/tables/${encodeURIComponent(tableId)}/items/${encodeURIComponent(itemId)}`
      );
    },

    async createTable(input: TablePayloadInput): Promise<DiningTable> {
      const dto = await scoped.apiPost<TableResponseDto>('/tables', input);
      return mapTableResponseDto(dto);
    },

    async updateTable(tableId: string, input: TablePayloadInput): Promise<DiningTable> {
      const dto = await scoped.apiPut<TableResponseDto>(
        `/tables/${encodeURIComponent(tableId)}`,
        input
      );
      return mapTableResponseDto(dto);
    },

    async deleteTable(tableId: string): Promise<void> {
      await scoped.apiDelete(`/tables/${encodeURIComponent(tableId)}`);
    },

    async createMenuItem(input: MenuItemPayloadInput): Promise<MenuItem> {
      const dto = await scoped.apiPost<MenuItemResponseDto>('/menu-items', input);
      return mapMenuItemResponseDto(dto);
    },

    async updateMenuItem(itemId: string, input: MenuItemPayloadInput): Promise<MenuItem> {
      const dto = await scoped.apiPut<MenuItemResponseDto>(
        `/menu-items/${encodeURIComponent(itemId)}`,
        input
      );
      return mapMenuItemResponseDto(dto);
    },

    async deleteMenuItem(itemId: string): Promise<void> {
      await scoped.apiDelete(`/menu-items/${encodeURIComponent(itemId)}`);
    },

    async createWaiter(input: WaiterPayloadInput): Promise<WaiterRecord> {
      const dto = await scoped.apiPost<WaiterResponseDto>('/waiters', input);
      return mapWaiterResponseDto(dto);
    },

    async updateWaiter(waiterId: string, input: WaiterPayloadInput): Promise<WaiterRecord> {
      const dto = await scoped.apiPut<WaiterResponseDto>(
        `/waiters/${encodeURIComponent(waiterId)}`,
        input
      );
      return mapWaiterResponseDto(dto);
    },

    async deleteWaiter(waiterId: string): Promise<void> {
      await scoped.apiDelete(`/waiters/${encodeURIComponent(waiterId)}`);
    },
  };
}
