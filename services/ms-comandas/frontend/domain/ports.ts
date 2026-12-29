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
} from './models';

export interface ComandasRepository {
  getState(): Promise<ComandasStateSnapshot>;
  getLookups(): Promise<ComandasLookups>;
  createOrder(input: CreateOrderInput): Promise<DiningTable>;
  advanceStage(tableId: string, stage: OrderStage): Promise<DiningTable>;
  removeOrderItem(tableId: string, itemId: string): Promise<void>;
  createTable(input: TablePayloadInput): Promise<DiningTable>;
  updateTable(tableId: string, input: TablePayloadInput): Promise<DiningTable>;
  deleteTable(tableId: string): Promise<void>;
  createMenuItem(input: MenuItemPayloadInput): Promise<MenuItem>;
  updateMenuItem(itemId: string, input: MenuItemPayloadInput): Promise<MenuItem>;
  deleteMenuItem(itemId: string): Promise<void>;
  createWaiter(input: WaiterPayloadInput): Promise<WaiterRecord>;
  updateWaiter(waiterId: string, input: WaiterPayloadInput): Promise<WaiterRecord>;
  deleteWaiter(waiterId: string): Promise<void>;
}
