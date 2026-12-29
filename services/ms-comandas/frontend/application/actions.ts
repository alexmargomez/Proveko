import type {
  ComandasWorkspaceData,
  DiningTable,
  MenuItem,
  MenuItemFormDraft,
  OrderStage,
  OrderStudioDraft,
  TableFormDraft,
  WaiterFormDraft,
  WaiterRecord,
} from '../domain/models';
import type { ComandasRepository } from '../domain/ports';
import {
  mergeMenuWithInventoryLookups,
  validateMenuItemDraft,
  validateOrderStudioDraft,
  validateTableDraft,
  validateWaiterDraft,
} from '../domain/rules';

export type ActionResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string };

export async function loadComandasWorkspace(
  repository: ComandasRepository,
  hasInventoryService: boolean
): Promise<ComandasWorkspaceData> {
  const statePromise = repository.getState();
  const lookupsPromise = hasInventoryService
    ? repository.getLookups().catch(() => ({ products: [], warehouses: [] }))
    : Promise.resolve({ products: [], warehouses: [] });

  const [state, lookups] = await Promise.all([statePromise, lookupsPromise]);
  const menuItems = mergeMenuWithInventoryLookups(state.products, lookups.products);

  return {
    nextMenuCode: state.nextMenuCode,
    nextWaiterCode: state.nextWaiterCode,
    tables: state.tables,
    menuItems,
    waiters: state.waiters,
    orderHistory: state.orderHistory,
  };
}

export async function submitStudioOrderAction(
  repository: ComandasRepository,
  draft: OrderStudioDraft,
  notesEnabled: boolean
): Promise<ActionResult<DiningTable>> {
  const validation = validateOrderStudioDraft(draft, notesEnabled);
  if (!validation.ok) return validation;
  const table = await repository.createOrder(validation.input);
  return { ok: true, data: table };
}

export async function advanceOrderStageAction(
  repository: ComandasRepository,
  tableId: string,
  nextStage: OrderStage
): Promise<DiningTable> {
  return repository.advanceStage(tableId, nextStage);
}

export async function removeOrderItemAction(
  repository: ComandasRepository,
  tableId: string,
  itemId: string
): Promise<void> {
  await repository.removeOrderItem(tableId, itemId);
}

export async function saveTableAction(
  repository: ComandasRepository,
  draft: TableFormDraft,
  editingTableId: string | null
): Promise<ActionResult<DiningTable>> {
  const validation = validateTableDraft(draft);
  if (!validation.ok) return validation;
  const table = editingTableId
    ? await repository.updateTable(editingTableId, validation.input)
    : await repository.createTable(validation.input);
  return { ok: true, data: table };
}

export async function deleteTableAction(
  repository: ComandasRepository,
  tableId: string
): Promise<void> {
  await repository.deleteTable(tableId);
}

export async function saveMenuItemAction(
  repository: ComandasRepository,
  draft: MenuItemFormDraft,
  editingItemId: string | null
): Promise<ActionResult<MenuItem>> {
  const validation = validateMenuItemDraft(draft);
  if (!validation.ok) return validation;
  const menuItem = editingItemId
    ? await repository.updateMenuItem(editingItemId, validation.input)
    : await repository.createMenuItem(validation.input);
  return { ok: true, data: menuItem };
}

export async function deleteMenuItemAction(
  repository: ComandasRepository,
  itemId: string
): Promise<void> {
  await repository.deleteMenuItem(itemId);
}

export async function saveWaiterAction(
  repository: ComandasRepository,
  draft: WaiterFormDraft,
  editingWaiterId: string | null
): Promise<ActionResult<WaiterRecord>> {
  const validation = validateWaiterDraft(draft);
  if (!validation.ok) return validation;
  const waiter = editingWaiterId
    ? await repository.updateWaiter(editingWaiterId, validation.input)
    : await repository.createWaiter(validation.input);
  return { ok: true, data: waiter };
}

export async function deleteWaiterAction(
  repository: ComandasRepository,
  waiterId: string
): Promise<void> {
  await repository.deleteWaiter(waiterId);
}
