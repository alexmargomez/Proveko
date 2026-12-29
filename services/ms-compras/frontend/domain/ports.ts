import type {
  ComprasLookups,
  ComprasSnapshot,
  CreateOrderInput,
  CreateSupplierInput,
  Supplier,
} from './models';

export interface ComprasRepository {
  fetchAll(): Promise<ComprasSnapshot>;
  fetchLookups(): Promise<ComprasLookups>;
  createSupplier(input: CreateSupplierInput): Promise<Supplier | null>;
  deleteSupplier(supplierId: string): Promise<void>;
  createOrder(input: CreateOrderInput): Promise<void>;
}
