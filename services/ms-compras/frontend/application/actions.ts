import type {
  ComprasLookups,
  ComprasSnapshot,
  OrderDraftInput,
  Supplier,
  SupplierFormValues,
} from '../domain/models';
import type { ComprasRepository } from '../domain/ports';
import { validateAndBuildOrderInput, validateAndBuildSupplierInput } from '../domain/rules';

export interface WorkspaceLoadResult {
  readonly snapshot: ComprasSnapshot | null;
  readonly lookups: ComprasLookups;
}

export type RegisterSupplierResult =
  | { readonly ok: true; readonly supplier: Supplier | null }
  | { readonly ok: false; readonly error: string };

export type SubmitOrderResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string };

export interface ComprasActions {
  loadWorkspace(inventoryEnabled: boolean): Promise<WorkspaceLoadResult>;
  registerSupplier(form: SupplierFormValues): Promise<RegisterSupplierResult>;
  removeSupplier(supplierId: string): Promise<void>;
  submitPurchaseOrder(draft: OrderDraftInput): Promise<SubmitOrderResult>;
}

const EMPTY_LOOKUPS: ComprasLookups = { products: [], warehouses: [] };

export const createComprasActions = (repository: ComprasRepository): ComprasActions => ({
  async loadWorkspace(inventoryEnabled: boolean): Promise<WorkspaceLoadResult> {
    let snapshot: ComprasSnapshot | null = null;
    try {
      snapshot = await repository.fetchAll();
    } catch {
      snapshot = null;
    }

    if (!inventoryEnabled) {
      return { snapshot, lookups: EMPTY_LOOKUPS };
    }

    try {
      const lookups = await repository.fetchLookups();
      return { snapshot, lookups };
    } catch {
      return { snapshot, lookups: EMPTY_LOOKUPS };
    }
  },

  async registerSupplier(form: SupplierFormValues): Promise<RegisterSupplierResult> {
    const validated = validateAndBuildSupplierInput(form);
    if (!validated.ok) {
      return validated;
    }
    const supplier = await repository.createSupplier(validated.input);
    return { ok: true, supplier };
  },

  async removeSupplier(supplierId: string): Promise<void> {
    await repository.deleteSupplier(supplierId);
  },

  async submitPurchaseOrder(draft: OrderDraftInput): Promise<SubmitOrderResult> {
    const validated = validateAndBuildOrderInput(draft);
    if (!validated.ok) {
      return validated;
    }
    await repository.createOrder(validated.input);
    return { ok: true };
  },
});
