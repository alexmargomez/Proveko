import {
  DEFAULT_NEXT_ORDER_CODE,
  DEFAULT_NEXT_SUPPLIER_CODE,
  type ComprasLookups,
  type ComprasSnapshot,
  type InventoryProductItem,
  type InventoryWarehouseItem,
  type PurchaseOrder,
  type Supplier,
} from '../domain/models';

export interface RawSupplierDto {
  id?: string;
  code?: string;
  nit?: string;
  name?: string;
  city?: string;
  phone?: string;
  email?: string;
  createdAt?: string;
}

export interface RawPurchaseOrderDto {
  id?: string;
  code?: string;
  supplierId?: string;
  supplierCode?: string;
  supplierName?: string;
  supplierNit?: string;
  productId?: string;
  productCode?: string;
  productName?: string;
  warehouseId?: string;
  warehouseName?: string;
  qty?: number;
  unitCost?: number;
  totalCost?: number;
  inventorySynced?: boolean;
  status?: string;
  createdBy?: string;
  createdAt?: string;
}

export interface RawComprasAllDto {
  ok?: boolean;
  nextSupplierCode?: string;
  nextOrderCode?: string;
  suppliers?: RawSupplierDto[];
  orders?: RawPurchaseOrderDto[];
}

export interface RawInventoryProductDto {
  id?: string;
  code?: string;
  name?: string;
  stock?: number;
  costPrice?: number;
  warehouseId?: string;
}

export interface RawInventoryWarehouseDto {
  id?: string;
  code?: string;
  name?: string;
  city?: string;
}

export interface RawComprasLookupsDto {
  ok?: boolean;
  products?: RawInventoryProductDto[];
  warehouses?: RawInventoryWarehouseDto[];
}

export const mapSupplier = (raw: RawSupplierDto): Supplier => ({
  id: String(raw.id || ''),
  code: String(raw.code || ''),
  nit: String(raw.nit || ''),
  name: String(raw.name || ''),
  city: String(raw.city || ''),
  phone: String(raw.phone || ''),
  email: String(raw.email || ''),
  createdAt: String(raw.createdAt || ''),
});

export const mapPurchaseOrder = (raw: RawPurchaseOrderDto): PurchaseOrder => ({
  id: String(raw.id || ''),
  code: String(raw.code || ''),
  supplierId: String(raw.supplierId || ''),
  supplierCode: String(raw.supplierCode || ''),
  supplierName: String(raw.supplierName || ''),
  supplierNit: String(raw.supplierNit || ''),
  productId: String(raw.productId || ''),
  productCode: String(raw.productCode || ''),
  productName: String(raw.productName || ''),
  warehouseId: String(raw.warehouseId || ''),
  warehouseName: String(raw.warehouseName || ''),
  qty: Number(raw.qty || 0),
  unitCost: Number(raw.unitCost || 0),
  totalCost: Number(raw.totalCost || 0),
  inventorySynced: Boolean(raw.inventorySynced),
  status: String(raw.status || ''),
  createdBy: String(raw.createdBy || ''),
  createdAt: String(raw.createdAt || ''),
});

export const mapComprasSnapshot = (raw: RawComprasAllDto): ComprasSnapshot => ({
  nextSupplierCode: raw.nextSupplierCode || DEFAULT_NEXT_SUPPLIER_CODE,
  nextOrderCode: raw.nextOrderCode || DEFAULT_NEXT_ORDER_CODE,
  suppliers: Array.isArray(raw.suppliers) ? raw.suppliers.map(mapSupplier) : [],
  orders: Array.isArray(raw.orders) ? raw.orders.map(mapPurchaseOrder) : [],
});

export const mapInventoryProduct = (raw: RawInventoryProductDto): InventoryProductItem => ({
  id: String(raw.id || ''),
  code: String(raw.code || ''),
  name: String(raw.name || ''),
  stock: Number(raw.stock || 0),
  costPrice: Number(raw.costPrice || 0),
  warehouseId: raw.warehouseId ? String(raw.warehouseId) : undefined,
});

export const mapInventoryWarehouse = (raw: RawInventoryWarehouseDto): InventoryWarehouseItem => ({
  id: String(raw.id || ''),
  code: String(raw.code || ''),
  name: String(raw.name || ''),
  city: raw.city ? String(raw.city) : undefined,
});

export const mapComprasLookups = (raw: RawComprasLookupsDto): ComprasLookups => ({
  products: Array.isArray(raw.products) ? raw.products.map(mapInventoryProduct) : [],
  warehouses: Array.isArray(raw.warehouses) ? raw.warehouses.map(mapInventoryWarehouse) : [],
});
