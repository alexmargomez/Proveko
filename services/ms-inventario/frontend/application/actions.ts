import {
  CreateWarehouseInput,
  InventoryState,
  Product,
  ProductStudioNature,
  RestockProductInput,
  SupplierRef,
  TransferProductInput,
  Warehouse,
} from '../domain/models';
import { InventarioRepository } from '../domain/ports';

export interface InventorySnapshot {
  state: InventoryState;
  suppliers: SupplierRef[];
}

export interface ProductDraftParams {
  nature: ProductStudioNature;
  name: string;
  category: string;
  warehouseId: string;
  supplierId: string;
  suppliers: readonly SupplierRef[];
  costPrice: number;
  salePrice: number;
  taxPct: number;
  stock: number;
  minStock: number;
  lotCode: string;
  expiryDate: string;
}

export interface SupplyRequestDraftParams {
  area: string;
  productId: string;
  products: readonly Product[];
  qty: number;
  notes: string;
}

export async function loadInventorySnapshot(
  repo: InventarioRepository,
  includeLookups: boolean
): Promise<InventorySnapshot> {
  const invPromise = repo.getAll();
  const lookupsPromise = includeLookups
    ? repo.getLookups().catch(() => ({ suppliers: [] as SupplierRef[] }))
    : Promise.resolve({ suppliers: [] as SupplierRef[] });

  const [state, lookups] = await Promise.all([invPromise, lookupsPromise]);
  return {
    state,
    suppliers: lookups.suppliers,
  };
}

export async function registerProductAction(
  repo: InventarioRepository,
  params: ProductDraftParams
): Promise<void> {
  const selectedSup = params.suppliers.find((s) => s.id === params.supplierId);
  const numericCost = Number(params.costPrice) || 0;
  const numericSale =
    params.nature === 'INSUMO' && (!Number(params.salePrice) || Number(params.salePrice) <= 0)
      ? numericCost
      : Number(params.salePrice) || 0;

  await repo.createProduct({
    name: params.name,
    category: params.category,
    warehouseId: params.warehouseId,
    supplierId: params.supplierId,
    supplierName: selectedSup?.name || '',
    costPrice: numericCost,
    salePrice: numericSale,
    taxPct: Number(params.taxPct) || 0,
    stock: Number(params.stock) || 0,
    minStock: Number(params.minStock) || 0,
    lotCode: params.nature === 'KIT' ? '' : params.lotCode,
    expiryDate: params.nature === 'KIT' ? '' : params.expiryDate,
  });
}

export async function adjustStockDeltaAction(
  repo: InventarioRepository,
  productId: string,
  delta: number
): Promise<void> {
  await repo.adjustProductDelta(productId, delta);
}

export async function createWarehouseAction(
  repo: InventarioRepository,
  input: CreateWarehouseInput
): Promise<Warehouse | null> {
  return repo.createWarehouse(input);
}

export async function restockProductAction(
  repo: InventarioRepository,
  productId: string,
  input: RestockProductInput
): Promise<void> {
  await repo.restockProduct(productId, {
    qty: Number(input.qty) || 0,
    unitCost: Number(input.unitCost) || 0,
    lotCode: input.lotCode,
    expiryDate: input.expiryDate,
  });
}

export async function transferProductAction(
  repo: InventarioRepository,
  productId: string,
  input: TransferProductInput
): Promise<void> {
  await repo.transferProduct(productId, {
    targetWarehouseId: input.targetWarehouseId,
    qty: Number(input.qty) || 0,
    note: input.note,
  });
}

export async function deleteProductAction(
  repo: InventarioRepository,
  productId: string
): Promise<void> {
  await repo.deleteProduct(productId);
}

export async function createSupplyRequestAction(
  repo: InventarioRepository,
  params: SupplyRequestDraftParams
): Promise<void> {
  const prod = params.products.find((p) => p.id === params.productId);
  await repo.createSupplyRequest({
    area: params.area,
    productId: params.productId,
    productName: prod?.name || '',
    qty: Number(params.qty) || 1,
    notes: params.notes,
  });
}
