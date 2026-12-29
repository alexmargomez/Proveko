export * from './constants';

export type OrderChannel = 'MESA' | 'DOMICILIO' | 'PARA_LLEVAR';
export type OrderStage = 'LIBRE' | 'NUEVA' | 'PREPARANDO' | 'LISTA' | 'ENTREGADA';
export type ChannelPillKey = 'ALL' | 'MESA' | 'DOMICILIO' | 'PARA_LLEVAR';
export type SalonDisplayMode = 'floor' | 'table';
export type AccountsSubTab = 'live' | 'history';

export type ComandasModuleKey =
  | 'mapa_mesas'
  | 'monitor_cocina'
  | 'catalogo_mesas'
  | 'carta_servicios'
  | 'directorio_meseros'
  | 'historial_comandas';

export interface ChannelCardOption {
  key: string;
  icon: string;
  title: string;
  description: string;
  badge?: string;
}

export interface OrderProcessStep {
  step: number | string;
  label: string;
  sublabel?: string;
  status: 'done' | 'active' | 'error' | 'pending';
  tooltip?: string;
  onClick?: () => void;
}

export interface MenuItem {
  id: string;
  code: string;
  name: string;
  category: string;
  salePrice: number;
  taxPct: number;
  fromInventory?: boolean;
}

export interface WaiterRecord {
  id: string;
  code: string;
  fullName: string;
  docId: string;
  phone: string;
  zone: string;
  shift: string;
  active: boolean;
}

export interface OrderItem {
  itemId: string;
  productId: string;
  name: string;
  qty: number;
  price: number;
  note: string;
}

export interface DiningTable {
  id: string;
  name: string;
  zone: string;
  waiter: string;
  status: string;
  orderCode?: string;
  channel?: string;
  orderStage?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  guests?: number;
  paymentHint?: string;
  openedAt?: string;
  items: OrderItem[];
  total: number;
}

export interface DraftOrderLine {
  draftId: string;
  productId: string;
  code: string;
  name: string;
  price: number;
  qty: number;
  note: string;
}

export interface OrderHistoryRecord {
  id: string;
  orderCode: string;
  channel: string;
  tableId: string;
  tableName: string;
  zone: string;
  waiter: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  guests?: number;
  paymentHint?: string;
  openedAt?: string;
  closedAt: string;
  invoiceNumber: string;
  status: string;
  items: OrderItem[];
  total: number;
}

export interface InventoryLookupProduct {
  id: string;
  code: string;
  name: string;
  category: string;
  salePrice: number;
  taxPct?: number;
}

export interface ComandasLookups {
  products: InventoryLookupProduct[];
  warehouses: Record<string, unknown>[];
}

export interface ComandasStateSnapshot {
  nextMenuCode: string;
  nextWaiterCode: string;
  tables: DiningTable[];
  products: MenuItem[];
  waiters: WaiterRecord[];
  orderHistory: OrderHistoryRecord[];
}

export interface ComandasWorkspaceData {
  nextMenuCode: string;
  nextWaiterCode: string;
  tables: DiningTable[];
  menuItems: MenuItem[];
  waiters: WaiterRecord[];
  orderHistory: OrderHistoryRecord[];
}

export interface CreateOrderItemInput {
  productId: string;
  name: string;
  price: number;
  qty: number;
  note: string;
}

export interface CreateOrderInput {
  channel: OrderChannel;
  tableId: string;
  waiter: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  guests: number;
  paymentHint: string;
  items: CreateOrderItemInput[];
}

export interface TablePayloadInput {
  name: string;
  zone: string;
  waiter: string;
  guests: number;
}

export interface MenuItemPayloadInput {
  name: string;
  category: string;
  salePrice: number;
  taxPct: number;
}

export interface WaiterPayloadInput {
  fullName: string;
  docId: string;
  phone: string;
  zone: string;
  shift: string;
  active: boolean;
}

export interface OrderStudioDraft {
  channel: OrderChannel;
  tableId: string;
  guests: string;
  waiter: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  cashChangeFor: string;
  pickupWindow: string;
  paymentMethod: string;
  draftLines: DraftOrderLine[];
}

export interface TableFormDraft {
  name: string;
  zone: string;
  waiter: string;
  capacity: string;
}

export interface MenuItemFormDraft {
  name: string;
  category: string;
  price: string;
  taxPct: string;
}

export interface WaiterFormDraft {
  fullName: string;
  docId: string;
  phone: string;
  zone: string;
  shift: string;
  active: string;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly input: T }
  | { readonly ok: false; readonly error: string };
