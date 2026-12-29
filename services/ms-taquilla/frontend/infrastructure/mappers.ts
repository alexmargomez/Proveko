import {
  DEFAULT_CUSTOMER_NAME,
  DEFAULT_NEXT_EVENT_CODE,
  DEFAULT_NEXT_TICKET_CODE,
  DEFAULT_PAYMENT_METHOD,
  DEFAULT_ZONE,
  type RemoteCustomer,
  type TaquillaState,
  type Ticket,
  type TicketingEvent,
} from '../domain/models';

export interface TicketingEventDto {
  readonly id?: string;
  readonly code?: string;
  readonly name?: string;
  readonly venue?: string;
  readonly eventDate?: string;
  readonly zone?: string;
  readonly basePrice?: number;
  readonly capacity?: number;
  readonly soldCount?: number;
  readonly createdAt?: string;
}

export interface TicketDto {
  readonly id?: string;
  readonly code?: string;
  readonly eventId?: string;
  readonly eventName?: string;
  readonly zone?: string;
  readonly customerId?: string;
  readonly customerName?: string;
  readonly customerNit?: string;
  readonly qty?: number;
  readonly unitPrice?: number;
  readonly total?: number;
  readonly paymentMethod?: string;
  readonly createdAt?: string;
}

export interface TaquillaAllDto {
  readonly ok?: boolean;
  readonly nextCode?: string;
  readonly nextEventCode?: string;
  readonly events?: TicketingEventDto[];
  readonly tickets?: TicketDto[];
}

export interface CreateEventResponseDto {
  readonly ok?: boolean;
  readonly event?: TicketingEventDto;
}

export interface RemoteCustomerDto {
  readonly id?: string;
  readonly name?: string;
  readonly nit?: string;
}

export interface TaquillaLookupsDto {
  readonly ok?: boolean;
  readonly customers?: RemoteCustomerDto[];
}

export function mapTicketingEventDto(dto: TicketingEventDto): TicketingEvent {
  return {
    id: dto.id || '',
    code: dto.code || '',
    name: dto.name || '',
    venue: dto.venue || '',
    eventDate: dto.eventDate || '',
    zone: dto.zone || DEFAULT_ZONE,
    basePrice: Number(dto.basePrice ?? 0) || 0,
    capacity: Number(dto.capacity ?? 0) || 0,
    soldCount: Number(dto.soldCount ?? 0) || 0,
    createdAt: dto.createdAt || '',
  };
}

export function mapTicketDto(dto: TicketDto): Ticket {
  return {
    id: dto.id || '',
    code: dto.code || '',
    eventId: dto.eventId || '',
    eventName: dto.eventName || '',
    zone: dto.zone || DEFAULT_ZONE,
    customerId: dto.customerId || '',
    customerName: dto.customerName || DEFAULT_CUSTOMER_NAME,
    customerNit: dto.customerNit || '',
    qty: Number(dto.qty ?? 0) || 0,
    unitPrice: Number(dto.unitPrice ?? 0) || 0,
    total: Number(dto.total ?? 0) || 0,
    paymentMethod: dto.paymentMethod || DEFAULT_PAYMENT_METHOD,
    createdAt: dto.createdAt || '',
  };
}

export function mapTaquillaAllDto(dto: TaquillaAllDto): TaquillaState {
  const events = Array.isArray(dto.events) ? dto.events.map(mapTicketingEventDto) : [];
  const tickets = Array.isArray(dto.tickets) ? dto.tickets.map(mapTicketDto) : [];
  return {
    nextCode: dto.nextCode || DEFAULT_NEXT_TICKET_CODE,
    nextEventCode: dto.nextEventCode || DEFAULT_NEXT_EVENT_CODE,
    events,
    tickets,
  };
}

export function mapCustomersLookupDto(dto: TaquillaLookupsDto): RemoteCustomer[] {
  if (!Array.isArray(dto.customers)) return [];
  return dto.customers
    .filter((item): item is RemoteCustomerDto => Boolean(item && item.id))
    .map((item) => ({
      id: item.id || '',
      name: item.name || '',
      nit: item.nit || '',
    }));
}
