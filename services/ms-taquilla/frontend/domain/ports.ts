import type {
  CreateEventInput,
  CreateTicketInput,
  RemoteCustomer,
  TaquillaState,
  TicketingEvent,
} from './models';

export interface TaquillaRepository {
  getAll(): Promise<TaquillaState>;
  getLookups(): Promise<RemoteCustomer[]>;
  createEvent(input: CreateEventInput): Promise<TicketingEvent>;
  createTicket(input: CreateTicketInput): Promise<void>;
}
