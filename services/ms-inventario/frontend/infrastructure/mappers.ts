import {
  EMPTY_INVENTORY_STATE,
  InventoryState,
  KardexMovement,
  Product,
  SupplierRef,
  SupplyRequest,
  Warehouse,
} from '../domain/models';

export interface InventoryAllDto {
  ok?: boolean;
  nextProductCode?: string;
  nextWarehouseCode?: string;
  nextRequestCode?: string;
  products?: Partial<Product>[];
  warehouses?: Partial<Warehouse>[];
  kardex?: Partial<KardexMovement>[];
  requests?: Partial<SupplyRequest>[];
}

export interface LookupsDto {
  ok?: boolean;
  suppliers?: Partial<SupplierRef>[];
}

export interface CreateWarehouseDto {
  ok?: boolean;
  warehouse?: Partial<Warehouse>;
}

export function mapWarehouseDto(raw: Partial<Warehouse>): Warehouse {
  return {
    id: String(raw.id || ''),
    code: String(raw.code || ''),
    name: String(raw.name || ''),
    location: String(raw.location || ''),
    manager: String(raw.manager || ''),
  };
}

export function mapProductDto(raw: Partial<Product>): Product {
  return {
    id: String(raw.id || ''),
    code: String(raw.code || ''),
    name: String(raw.name || ''),
    category: String(raw.category || ''),
    warehouseId: String(raw.warehouseId || ''),
    warehouseName: String(raw.warehouseName || ''),
    supplierId: String(raw.supplierId || ''),
    supplierName: String(raw.supplierName || ''),
    costPrice: Number(raw.costPrice) || 0,
    salePrice: Number(raw.salePrice) || 0,
    taxPct: Number(raw.taxPct) || 0,
    stock: Number(raw.stock) || 0,
    minStock: Number(raw.minStock) || 0,
    lotCode: String(raw.lotCode || ''),
    expiryDate: String(raw.expiryDate || ''),
  };
}

export function mapKardexDto(raw: Partial<KardexMovement>): KardexMovement {
  return {
    id: String(raw.id || ''),
    date: String(raw.date || ''),
    type: String(raw.type || ''),
    productId: String(raw.productId || ''),
    productCode: String(raw.productCode || ''),
    productName: String(raw.productName || ''),
    warehouseName: String(raw.warehouseName || ''),
    qty: Number(raw.qty) || 0,
    unitCost: Number(raw.unitCost) || 0,
    balanceAfter: Number(raw.balanceAfter) || 0,
    reference: String(raw.reference || ''),
  };
}

export function mapSupplyRequestDto(raw: Partial<SupplyRequest>): SupplyRequest {
  return {
    id: String(raw.id || ''),
    code: String(raw.code || ''),
    date: String(raw.date || ''),
    area: String(raw.area || ''),
    productId: String(raw.productId || ''),
    productName: String(raw.productName || ''),
    qty: Number(raw.qty) || 0,
    status: String(raw.status || ''),
    notes: String(raw.notes || ''),
  };
}

export function mapSupplierDto(raw: Partial<SupplierRef>): SupplierRef {
  return {
    id: String(raw.id || ''),
    name: String(raw.name || ''),
  };
}

export function mapInventoryAllResponse(dto: InventoryAllDto | null | undefined): InventoryState {
  if (!dto) return { ...EMPTY_INVENTORY_STATE };
  return {
    ok: dto.ok ?? true,
    nextProductCode: dto.nextProductCode || EMPTY_INVENTORY_STATE.nextProductCode,
    nextWarehouseCode: dto.nextWarehouseCode || EMPTY_INVENTORY_STATE.nextWarehouseCode,
    nextRequestCode: dto.nextRequestCode || EMPTY_INVENTORY_STATE.nextRequestCode,
    products: Array.isArray(dto.products) ? dto.products.map(mapProductDto) : [],
    warehouses: Array.isArray(dto.warehouses) ? dto.warehouses.map(mapWarehouseDto) : [],
    kardex: Array.isArray(dto.kardex) ? dto.kardex.map(mapKardexDto) : [],
    requests: Array.isArray(dto.requests) ? dto.requests.map(mapSupplyRequestDto) : [],
  };
}

export function mapLookupsResponse(dto: LookupsDto | null | undefined): { suppliers: SupplierRef[] } {
  const list = Array.isArray(dto?.suppliers) ? dto.suppliers : [];
  return {
    suppliers: list.map(mapSupplierDto).filter((s) => Boolean(s.id)),
  };
}
