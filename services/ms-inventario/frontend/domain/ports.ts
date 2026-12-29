import {
  CreateProductInput,
  CreateSupplyRequestInput,
  CreateWarehouseInput,
  InventoryState,
  RestockProductInput,
  SupplierRef,
  TransferProductInput,
  Warehouse,
} from './models';

export interface InventarioRepository {
  getAll(): Promise<InventoryState>;
  getLookups(): Promise<{ suppliers: SupplierRef[] }>;
  createProduct(input: CreateProductInput): Promise<void>;
  adjustProductDelta(productId: string, delta: number): Promise<void>;
  createWarehouse(input: CreateWarehouseInput): Promise<Warehouse | null>;
  restockProduct(productId: string, input: RestockProductInput): Promise<void>;
  transferProduct(productId: string, input: TransferProductInput): Promise<void>;
  deleteProduct(productId: string): Promise<void>;
  createSupplyRequest(input: CreateSupplyRequestInput): Promise<void>;
}
