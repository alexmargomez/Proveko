import type {
  CustomerOption,
  OrderFormDraft,
  SettlementRecord,
  TallerState,
  Vehicle,
  VehicleFormDraft,
  WorkOrder,
  Worker,
  WorkerFormDraft,
} from '../domain/models';
import type { TallerRepository } from '../domain/ports';
import {
  validateOrderDraft,
  validateVehicleDraft,
  validateWorkerDraft,
} from '../domain/rules';

export interface TallerWorkspaceSnapshot {
  readonly state: TallerState;
  readonly customers: CustomerOption[];
}

export type ActionOutcome<T = void> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string };

export async function loadTallerWorkspace(
  repository: TallerRepository,
  hasClientesService: boolean
): Promise<TallerWorkspaceSnapshot> {
  const statePromise = repository.getState();
  const customersPromise: Promise<CustomerOption[]> = hasClientesService
    ? repository.getCustomerLookups().catch(() => [])
    : Promise.resolve([]);
  const [state, customers] = await Promise.all([statePromise, customersPromise]);
  return { state, customers };
}

export async function registerVehicleAction(
  repository: TallerRepository,
  draft: VehicleFormDraft,
  customers: readonly CustomerOption[]
): Promise<ActionOutcome<Vehicle>> {
  const validation = validateVehicleDraft(draft, customers);
  if (!validation.ok) return validation;
  const vehicle = await repository.createVehicle(validation.input);
  return { ok: true, data: vehicle };
}

export async function deleteVehicleAction(
  repository: TallerRepository,
  vehicleId: string
): Promise<void> {
  await repository.deleteVehicle(vehicleId);
}

export async function createWorkOrderAction(
  repository: TallerRepository,
  draft: OrderFormDraft,
  customers: readonly CustomerOption[]
): Promise<ActionOutcome<WorkOrder>> {
  const validation = validateOrderDraft(draft, customers);
  if (!validation.ok) return validation;
  const order = await repository.createOrder(validation.input);
  return { ok: true, data: order };
}

export async function advanceOrderStageAction(
  repository: TallerRepository,
  orderId: string,
  status: string
): Promise<void> {
  await repository.advanceOrderStage(orderId, status);
}

export async function registerWorkerAction(
  repository: TallerRepository,
  draft: WorkerFormDraft
): Promise<ActionOutcome<Worker>> {
  const validation = validateWorkerDraft(draft);
  if (!validation.ok) return validation;
  const worker = await repository.createWorker(validation.input);
  return { ok: true, data: worker };
}

export async function settleWorkerAction(
  repository: TallerRepository,
  workerId: string
): Promise<SettlementRecord> {
  return repository.settleWorker(workerId);
}
