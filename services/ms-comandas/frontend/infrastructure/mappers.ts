import type {
  ComandasLookups,
  ComandasStateSnapshot,
  DiningTable,
  InventoryLookupProduct,
  MenuItem,
  OrderHistoryRecord,
  WaiterRecord,
} from '../domain/models';

export interface ComandasStateDto {
  ok?: boolean;
  nextMenuCode?: string;
  nextWaiterCode?: string;
  tables?: DiningTable[];
  products?: MenuItem[];
  waiters?: WaiterRecord[];
  orderHistory?: OrderHistoryRecord[];
}

export interface ComandasLookupsDto {
  ok?: boolean;
  products?: InventoryLookupProduct[];
  warehouses?: Record<string, unknown>[];
}

export interface TableResponseDto {
  ok?: boolean;
  table: DiningTable;
}

export interface MenuItemResponseDto {
  ok?: boolean;
  menuItem: MenuItem;
}

export interface WaiterResponseDto {
  ok?: boolean;
  waiter: WaiterRecord;
}

export function mapComandasStateDto(dto: ComandasStateDto): ComandasStateSnapshot {
  return {
    nextMenuCode: dto.nextMenuCode || 'MNU-209',
    nextWaiterCode: dto.nextWaiterCode || 'MSR-305',
    tables: Array.isArray(dto.tables) ? dto.tables : [],
    products: Array.isArray(dto.products) ? dto.products : [],
    waiters: Array.isArray(dto.waiters) ? dto.waiters : [],
    orderHistory: Array.isArray(dto.orderHistory) ? dto.orderHistory : [],
  };
}

export function mapComandasLookupsDto(dto: ComandasLookupsDto): ComandasLookups {
  return {
    products: Array.isArray(dto.products) ? dto.products : [],
    warehouses: Array.isArray(dto.warehouses) ? dto.warehouses : [],
  };
}

export function mapTableResponseDto(dto: TableResponseDto): DiningTable {
  return dto.table;
}

export function mapMenuItemResponseDto(dto: MenuItemResponseDto): MenuItem {
  return dto.menuItem;
}

export function mapWaiterResponseDto(dto: WaiterResponseDto): WaiterRecord {
  return dto.waiter;
}
