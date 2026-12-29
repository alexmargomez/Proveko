import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type {
  CreateEventInput,
  CreateTicketInput,
  RemoteCustomer,
  TaquillaState,
  TicketingEvent,
} from '../domain/models';
import type { TaquillaRepository } from '../domain/ports';
import {
  mapCustomersLookupDto,
  mapTaquillaAllDto,
  mapTicketingEventDto,
  type CreateEventResponseDto,
  type TaquillaAllDto,
  type TaquillaLookupsDto,
} from './mappers';

const TAQUILLA_API_PREFIX = '/api/v1/taquilla';

export function createHttpTaquillaRepository(baseTransport: HttpTransport): TaquillaRepository {
  const scoped = createScopedTransport(baseTransport, TAQUILLA_API_PREFIX);

  return {
    async getAll(): Promise<TaquillaState> {
      const dto = await scoped.apiGet<TaquillaAllDto>('/all');
      return mapTaquillaAllDto(dto);
    },

    async getLookups(): Promise<RemoteCustomer[]> {
      const dto = await scoped.apiGet<TaquillaLookupsDto>('/lookups');
      return mapCustomersLookupDto(dto);
    },

    async createEvent(input: CreateEventInput): Promise<TicketingEvent> {
      const dto = await scoped.apiPost<CreateEventResponseDto>('/events', input);
      return mapTicketingEventDto(dto.event || {});
    },

    async createTicket(input: CreateTicketInput): Promise<void> {
      await scoped.apiPost('/tickets', input);
    },
  };
}
