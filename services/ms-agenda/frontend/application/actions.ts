import type {
  AgendaState,
  CreateResourceDraft,
  ExternalCustomerItem,
  ProfResource,
  ScheduleAppointmentDraft,
} from '../domain/models';
import type { AgendaRepository } from '../domain/ports';
import {
  validateCreateResourceDraft,
  validateScheduleAppointmentDraft,
} from '../domain/rules';

export interface AgendaWorkspaceSnapshot {
  readonly state: AgendaState | null;
  readonly customers: ExternalCustomerItem[];
}

export type ActionOutcome<T = void> =
  | { readonly ok: true; readonly data?: T }
  | { readonly ok: false; readonly error: string };

export async function loadAgendaWorkspace(
  repository: AgendaRepository,
  clientesEnabled: boolean
): Promise<AgendaWorkspaceSnapshot> {
  const statePromise: Promise<AgendaState | null> = repository.getAll().catch(() => null);
  const customersPromise: Promise<ExternalCustomerItem[]> = clientesEnabled
    ? repository
        .getLookups()
        .then((res) => res.customers)
        .catch(() => [])
    : Promise.resolve([]);

  const [state, customers] = await Promise.all([statePromise, customersPromise]);
  return { state, customers };
}

export async function createResourceAction(
  repository: AgendaRepository,
  draft: CreateResourceDraft
): Promise<ActionOutcome<ProfResource | null>> {
  const validation = validateCreateResourceDraft(draft);
  if (!validation.ok) {
    return validation;
  }
  const resource = await repository.createResource(validation.input);
  return { ok: true, data: resource };
}

export async function scheduleAppointmentAction(
  repository: AgendaRepository,
  draft: ScheduleAppointmentDraft,
  customers: readonly ExternalCustomerItem[],
  showClientDirectory: boolean
): Promise<ActionOutcome> {
  const validation = validateScheduleAppointmentDraft(draft, customers, showClientDirectory);
  if (!validation.ok) {
    return validation;
  }
  await repository.createAppointment(validation.input);
  return { ok: true };
}

export async function cancelAppointmentAction(
  repository: AgendaRepository,
  appointmentId: string
): Promise<void> {
  await repository.deleteAppointment(appointmentId);
}
