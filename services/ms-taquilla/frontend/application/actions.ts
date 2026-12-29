import type {
  CreateEventDraft,
  CreateTicketDraft,
  RemoteCustomer,
  TaquillaState,
  TicketingEvent,
} from '../domain/models';
import type { TaquillaRepository } from '../domain/ports';
import { validateEventDraft, validateTicketDraft } from '../domain/rules';

export interface TaquillaWorkspaceSnapshot {
  readonly state: TaquillaState;
  readonly customers: RemoteCustomer[];
}

export type CreateEventOutcome =
  | { readonly ok: true; readonly event: TicketingEvent }
  | { readonly ok: false; readonly error: string };

export type IssueTicketOutcome =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string };

export async function loadTaquillaWorkspace(
  repository: TaquillaRepository,
  hasClientesService: boolean
): Promise<TaquillaWorkspaceSnapshot> {
  const customersPromise: Promise<RemoteCustomer[]> = hasClientesService
    ? repository.getLookups().catch(() => [])
    : Promise.resolve([]);

  const [state, customers] = await Promise.all([repository.getAll(), customersPromise]);
  return { state, customers };
}

export async function createEventAction(
  repository: TaquillaRepository,
  draft: CreateEventDraft
): Promise<CreateEventOutcome> {
  const validation = validateEventDraft(draft);
  if (!validation.ok) return validation;
  const event = await repository.createEvent(validation.input);
  return { ok: true, event };
}

export async function issueTicketAction(
  repository: TaquillaRepository,
  draft: CreateTicketDraft,
  activeEvent: TicketingEvent | null
): Promise<IssueTicketOutcome> {
  const validation = validateTicketDraft(draft, activeEvent);
  if (!validation.ok) return validation;
  await repository.createTicket(validation.input);
  return { ok: true };
}
