import {
  DEFAULT_CUSTOMER_NAME,
  DEFAULT_CUSTOMER_NIT,
  DEFAULT_EVENT_VENUE,
  DEFAULT_PAYMENT_METHOD,
  DEFAULT_ZONE,
  type CapacityTone,
  type CreateEventDraft,
  type CreateEventInput,
  type CreateTicketDraft,
  type CreateTicketInput,
  type EventCapacityMetrics,
  type TaquillaMetrics,
  type Ticket,
  type TicketingEvent,
  type ZoneBadgeTone,
} from './models';

export type ValidationResult<T> =
  | { readonly ok: true; readonly input: T }
  | { readonly ok: false; readonly error: string };

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createInitialTicketDraft(): CreateTicketDraft {
  return {
    eventId: '',
    zone: DEFAULT_ZONE,
    customerId: '',
    customerName: DEFAULT_CUSTOMER_NAME,
    customerNit: DEFAULT_CUSTOMER_NIT,
    qty: '1',
    unitPrice: '35000',
    paymentMethod: DEFAULT_PAYMENT_METHOD,
  };
}

export function createInitialEventDraft(): CreateEventDraft {
  return {
    name: '',
    venue: DEFAULT_EVENT_VENUE,
    eventDate: todayIsoDate(),
    zone: DEFAULT_ZONE,
    basePrice: '45000',
    capacity: '150',
  };
}

export function resolveCapacityTone(pct: number): CapacityTone {
  if (pct >= 90) return 'rose';
  if (pct >= 65) return 'amber';
  return 'emerald';
}

export function resolveEventZoneTone(zone: string): ZoneBadgeTone {
  if (zone.includes('Palco')) return 'purple';
  if (zone.includes('VIP')) return 'blue';
  return 'emerald';
}

export function resolveTicketZoneTone(zone: string): ZoneBadgeTone {
  if (zone.includes('Palco')) return 'purple';
  if (zone.includes('VIP')) return 'blue';
  if (zone.includes('Cortesía')) return 'amber';
  return 'emerald';
}

export function computeEventCapacity(ev: TicketingEvent): EventCapacityMetrics {
  const capacity = Math.max(0, ev.capacity || 0);
  const sold = Math.max(0, ev.soldCount || 0);
  const available = capacity > 0 ? Math.max(0, capacity - sold) : null;
  const pct = capacity > 0 ? Math.min(100, Math.round((sold / capacity) * 100)) : 0;
  return {
    capacity,
    sold,
    available,
    pct,
    tone: resolveCapacityTone(pct),
    soldOut: available === 0,
  };
}

export function computeZonePricing(
  nextZone: string,
  activeEvent: TicketingEvent | null,
  currentPaymentMethod: string
): { readonly unitPrice: string; readonly paymentMethod: string } {
  const base = activeEvent?.basePrice ?? 40000;
  if (nextZone === 'Cortesía Autorizada') {
    return { unitPrice: '0', paymentMethod: 'Cortesía' };
  }

  const nextPayment =
    currentPaymentMethod === 'Cortesía' ? DEFAULT_PAYMENT_METHOD : currentPaymentMethod;

  if (activeEvent && activeEvent.zone === nextZone) {
    return { unitPrice: String(base), paymentMethod: nextPayment };
  }
  if (nextZone === 'Palco Empresarial') {
    return { unitPrice: String(Math.round(base * 1.8)), paymentMethod: nextPayment };
  }
  if (nextZone === 'VIP / Preferencial') {
    return { unitPrice: String(Math.round(base * 1.35)), paymentMethod: nextPayment };
  }
  return { unitPrice: String(base), paymentMethod: nextPayment };
}

export function computeTaquillaMetrics(
  events: readonly TicketingEvent[],
  tickets: readonly Ticket[]
): TaquillaMetrics {
  let totalAdmissions = 0;
  let totalBoxOffice = 0;
  const countByZone: Record<string, number> = {};

  for (const ticket of tickets) {
    totalAdmissions += Number(ticket.qty || 0);
    totalBoxOffice += Number(ticket.total || 0);
    countByZone[ticket.zone] = (countByZone[ticket.zone] || 0) + 1;
  }

  let totalCapacity = 0;
  let totalSoldSeats = 0;
  for (const ev of events) {
    totalCapacity += Math.max(0, ev.capacity || 0);
    totalSoldSeats += Math.max(0, ev.soldCount || 0);
  }

  return {
    totalAdmissions,
    totalBoxOffice,
    totalCapacity,
    totalSoldSeats,
    totalRemainingSeats: Math.max(0, totalCapacity - totalSoldSeats),
    countByZone,
  };
}

export function filterEvents(
  events: readonly TicketingEvent[],
  eventFilter: string,
  zonePillFilter: string,
  searchQuery: string
): TicketingEvent[] {
  const q = searchQuery.trim().toLowerCase();
  return events.filter((ev) => {
    if (eventFilter && ev.id !== eventFilter) return false;
    if (zonePillFilter !== 'ALL' && ev.zone !== zonePillFilter) return false;
    if (!q) return true;
    return (
      ev.name.toLowerCase().includes(q) ||
      ev.code.toLowerCase().includes(q) ||
      (ev.venue || '').toLowerCase().includes(q) ||
      ev.zone.toLowerCase().includes(q)
    );
  });
}

export function filterTickets(
  tickets: readonly Ticket[],
  eventFilter: string,
  zonePillFilter: string,
  searchQuery: string
): Ticket[] {
  const q = searchQuery.trim().toLowerCase();
  return tickets.filter((tkt) => {
    if (eventFilter && tkt.eventId !== eventFilter) return false;
    if (zonePillFilter !== 'ALL' && tkt.zone !== zonePillFilter) return false;
    if (!q) return true;
    return (
      tkt.code.toLowerCase().includes(q) ||
      tkt.customerName.toLowerCase().includes(q) ||
      (tkt.customerNit || '').toLowerCase().includes(q) ||
      tkt.eventName.toLowerCase().includes(q) ||
      tkt.zone.toLowerCase().includes(q)
    );
  });
}

export function validateEventDraft(draft: CreateEventDraft): ValidationResult<CreateEventInput> {
  const numPrice = Number(draft.basePrice);
  const numCap = Number(draft.capacity);
  if (
    !draft.name.trim() ||
    !Number.isFinite(numPrice) ||
    numPrice < 0 ||
    !Number.isFinite(numCap) ||
    numCap < 1
  ) {
    return {
      ok: false,
      error: 'Completa el nombre de la función, precio válido y aforo mayor a cero.',
    };
  }
  return {
    ok: true,
    input: {
      name: draft.name.trim(),
      venue: draft.venue.trim(),
      eventDate: draft.eventDate,
      zone: draft.zone,
      basePrice: numPrice,
      capacity: Math.trunc(numCap),
    },
  };
}

export function validateTicketDraft(
  draft: CreateTicketDraft,
  activeEvent: TicketingEvent | null
): ValidationResult<CreateTicketInput> {
  const numQty = Number(draft.qty);
  const numPrice = Number(draft.unitPrice);
  if (!draft.eventId) {
    return {
      ok: false,
      error: 'Selecciona un evento o crea una función antes de emitir boletas.',
    };
  }
  if (!Number.isInteger(numQty) || numQty < 1 || !Number.isFinite(numPrice) || numPrice < 0) {
    return {
      ok: false,
      error: 'Ingresa una cantidad entera mayor o igual a 1 y un precio válido.',
    };
  }
  return {
    ok: true,
    input: {
      eventId: draft.eventId,
      eventName: activeEvent?.name || '',
      zone: draft.zone,
      customerId: draft.customerId,
      customerName: draft.customerName.trim() || DEFAULT_CUSTOMER_NAME,
      customerNit: draft.customerNit.trim() || DEFAULT_CUSTOMER_NIT,
      qty: numQty,
      unitPrice: numPrice,
      paymentMethod: draft.paymentMethod,
    },
  };
}
