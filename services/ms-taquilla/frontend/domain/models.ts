export interface TicketingEvent {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly venue: string;
  readonly eventDate: string;
  readonly zone: string;
  readonly basePrice: number;
  readonly capacity: number;
  readonly soldCount: number;
  readonly createdAt: string;
}

export interface Ticket {
  readonly id: string;
  readonly code: string;
  readonly eventId: string;
  readonly eventName: string;
  readonly zone: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly customerNit: string;
  readonly qty: number;
  readonly unitPrice: number;
  readonly total: number;
  readonly paymentMethod: string;
  readonly createdAt: string;
}

export interface RemoteCustomer {
  readonly id: string;
  readonly name: string;
  readonly nit: string;
}

export interface TaquillaState {
  readonly nextCode: string;
  readonly nextEventCode: string;
  readonly events: TicketingEvent[];
  readonly tickets: Ticket[];
}

export type TaquillaDisplayMode = 'board' | 'table';
export type CapacityTone = 'emerald' | 'amber' | 'rose';
export type ZoneBadgeTone = 'purple' | 'blue' | 'amber' | 'emerald';

export interface CreateEventDraft {
  readonly name: string;
  readonly venue: string;
  readonly eventDate: string;
  readonly zone: string;
  readonly basePrice: string;
  readonly capacity: string;
}

export interface CreateEventInput {
  readonly name: string;
  readonly venue: string;
  readonly eventDate: string;
  readonly zone: string;
  readonly basePrice: number;
  readonly capacity: number;
}

export interface CreateTicketDraft {
  readonly eventId: string;
  readonly zone: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly customerNit: string;
  readonly qty: string;
  readonly unitPrice: string;
  readonly paymentMethod: string;
}

export interface CreateTicketInput {
  readonly eventId: string;
  readonly eventName: string;
  readonly zone: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly customerNit: string;
  readonly qty: number;
  readonly unitPrice: number;
  readonly paymentMethod: string;
}

export interface ZoneTypeCardOption {
  readonly key: string;
  readonly icon: string;
  readonly title: string;
  readonly description: string;
  readonly badge: string;
}

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export interface EventCapacityMetrics {
  readonly capacity: number;
  readonly sold: number;
  readonly available: number | null;
  readonly pct: number;
  readonly tone: CapacityTone;
  readonly soldOut: boolean;
}

export interface TaquillaMetrics {
  readonly totalAdmissions: number;
  readonly totalBoxOffice: number;
  readonly totalCapacity: number;
  readonly totalSoldSeats: number;
  readonly totalRemainingSeats: number;
  readonly countByZone: Readonly<Record<string, number>>;
}

export const DEFAULT_NEXT_TICKET_CODE = 'TKT-5001';
export const DEFAULT_NEXT_EVENT_CODE = 'EVT-3001';
export const DEFAULT_CUSTOMER_NAME = 'Comprador Mostrador';
export const DEFAULT_CUSTOMER_NIT = '222222222222';
export const DEFAULT_EVENT_VENUE = 'Escenario Principal';
export const DEFAULT_ZONE = 'General';
export const DEFAULT_PAYMENT_METHOD = 'Efectivo';
export const QUICK_QTY_OPTIONS = [1, 2, 3, 4, 6, 10] as const;

export const ZONE_TYPE_CARDS: ZoneTypeCardOption[] = [
  {
    key: 'Palco Empresarial',
    icon: '👑',
    title: 'VIP / Palco',
    description: 'Ubicación exclusiva numerada con mesa o servicio preferencial de palco.',
    badge: 'Exclusivo',
  },
  {
    key: 'VIP / Preferencial',
    icon: '💎',
    title: 'Platino / Preferencial',
    description: 'Zona central delantera con visibilidad privilegiada y acceso rápido.',
    badge: 'Preferencial',
  },
  {
    key: 'General',
    icon: '🎟️',
    title: 'General',
    description: 'Acceso estándar a gradería o platea general del escenario.',
    badge: 'Estándar',
  },
  {
    key: 'Cortesía Autorizada',
    icon: '🎁',
    title: 'Cortesía Autorizada',
    description: 'Pase institucional sin cobro en caja con descuento automático de aforo.',
    badge: '$0',
  },
];

export const EVENT_ZONE_OPTIONS: SelectOption[] = [
  { value: 'General', label: 'General' },
  { value: 'VIP / Preferencial', label: 'VIP / Preferencial' },
  { value: 'Palco Empresarial', label: 'Palco Empresarial' },
];

export const PAYMENT_METHOD_OPTIONS: SelectOption[] = [
  { value: 'Efectivo', label: 'Efectivo' },
  { value: 'Tarjeta / Datáfono', label: 'Tarjeta / Datáfono' },
  { value: 'Transferencia QR', label: 'Transferencia QR' },
  { value: 'Cortesía', label: 'Cortesía' },
];
