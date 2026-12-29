import {
  DAILY_SLOT_TARGET,
  type AgendaFilterState,
  type Appointment,
  type AppointmentStepNode,
  type CreateAppointmentInput,
  type CreateResourceDraft,
  type CreateResourceInput,
  type ExternalCustomerItem,
  type ProfResource,
  type ResourceOccupancyItem,
  type ScheduleAppointmentDraft,
} from './models';

export type ValidationResult<T> =
  | { readonly ok: true; readonly input: T }
  | { readonly ok: false; readonly error: string };

export function getDefaultAppointmentDateTime(): string {
  const d = new Date(Date.now() + 3600 * 1000);
  return d.toISOString().slice(0, 16);
}

export function getTodayDatePrefix(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isAppointmentToday(apt: Appointment, todayPrefix: string): boolean {
  return apt.dateTime.startsWith(todayPrefix);
}

export function formatAppointmentClock(dateTime: string): string {
  return dateTime.includes('T') ? dateTime.replace('T', ' · ') : dateTime;
}

export function validateCreateResourceDraft(
  draft: CreateResourceDraft
): ValidationResult<CreateResourceInput> {
  const name = draft.name.trim();
  if (!name) {
    return { ok: false, error: 'Ingresa el nombre del profesional o recurso.' };
  }
  return {
    ok: true,
    input: {
      name,
      specialty: draft.specialty.trim() || 'Especialista General',
      phone: draft.phone.trim(),
    },
  };
}

export function validateScheduleAppointmentDraft(
  draft: ScheduleAppointmentDraft,
  customers: readonly ExternalCustomerItem[],
  showClientDirectory: boolean
): ValidationResult<CreateAppointmentInput> {
  if (!draft.resourceId || !draft.dateTime || !draft.serviceName.trim()) {
    return {
      ok: false,
      error: 'Selecciona el profesional/recurso, la fecha/hora y el motivo de la cita.',
    };
  }

  let resolvedCustomerId = '';
  let resolvedCustomerName = draft.manualCustomerName.trim();
  let resolvedCustomerNit = draft.manualCustomerNit.trim();
  let resolvedCustomerPhone = draft.manualCustomerPhone.trim();

  if (showClientDirectory) {
    const found = customers.find((c) => c.id === draft.customerId);
    if (!found) {
      return {
        ok: false,
        error: 'Selecciona un cliente del directorio o activa el ingreso directo.',
      };
    }
    resolvedCustomerId = found.id;
    resolvedCustomerName = found.name;
    resolvedCustomerNit = found.nit;
    resolvedCustomerPhone = found.phone || '';
  } else if (!resolvedCustomerName) {
    return {
      ok: false,
      error: 'Ingresa el nombre completo del cliente o paciente.',
    };
  }

  return {
    ok: true,
    input: {
      resourceId: draft.resourceId,
      customerId: resolvedCustomerId,
      customerName: resolvedCustomerName,
      customerNit: resolvedCustomerNit,
      customerPhone: resolvedCustomerPhone,
      dateTime: draft.dateTime,
      serviceName: draft.serviceName.trim(),
      notes: draft.notes.trim(),
    },
  };
}

export function filterAppointments(
  appointments: readonly Appointment[],
  filter: AgendaFilterState
): Appointment[] {
  const q = filter.searchQuery.trim().toLowerCase();
  return appointments.filter((apt) => {
    const isToday = isAppointmentToday(apt, filter.todayPrefix);
    if (filter.timePillFilter === 'TODAY' && !isToday) return false;
    if (filter.timePillFilter === 'UPCOMING' && isToday) return false;
    if (filter.resourceFilter && apt.resourceId !== filter.resourceFilter) return false;
    if (!q) return true;
    return (
      apt.code.toLowerCase().includes(q) ||
      apt.customerName.toLowerCase().includes(q) ||
      (apt.customerNit || '').toLowerCase().includes(q) ||
      apt.resourceName.toLowerCase().includes(q) ||
      apt.serviceName.toLowerCase().includes(q)
    );
  });
}

export function computeAgendaCounts(
  appointments: readonly Appointment[],
  todayPrefix: string
): { readonly total: number; readonly today: number; readonly upcoming: number } {
  const today = appointments.filter((a) => isAppointmentToday(a, todayPrefix)).length;
  return {
    total: appointments.length,
    today,
    upcoming: Math.max(0, appointments.length - today),
  };
}

export function computeResourceOccupancy(
  resources: readonly ProfResource[],
  appointments: readonly Appointment[],
  todayPrefix: string
): ResourceOccupancyItem[] {
  const totals = new Map<string, number>();
  const todays = new Map<string, number>();
  for (const apt of appointments) {
    totals.set(apt.resourceId, (totals.get(apt.resourceId) || 0) + 1);
    if (isAppointmentToday(apt, todayPrefix)) {
      todays.set(apt.resourceId, (todays.get(apt.resourceId) || 0) + 1);
    }
  }

  return resources.map((resource) => {
    const totalCount = totals.get(resource.id) || 0;
    const todayCount = todays.get(resource.id) || 0;
    const loadPct = Math.min(
      100,
      Math.round((Math.max(todayCount, totalCount) / DAILY_SLOT_TARGET) * 100)
    );
    return { resource, todayCount, totalCount, loadPct };
  });
}

export function buildAppointmentSteps(isToday: boolean): AppointmentStepNode[] {
  return [
    { step: 1, label: 'Reserva', status: 'done' },
    { step: 2, label: isToday ? 'En Sala / Hoy' : 'Programada', status: isToday ? 'active' : 'pending' },
    { step: 3, label: 'Atención', status: 'pending' },
  ];
}

export function buildAppointmentReceiptPayload(apt: Appointment): Record<string, unknown> {
  return {
    document_type: 'COMPROBANTE DE CITA Y RESERVA',
    layout_variant: 'media_carta',
    document_number: apt.code,
    issue_date: apt.createdAt,
    customer_name: apt.customerName,
    customer_nit: apt.customerNit,
    customer_phone: apt.customerPhone,
    extra_fields: {
      'Fecha y Hora Programada': apt.dateTime,
      'Profesional / Recurso': apt.resourceName,
      Especialidad: apt.resourceSpecialty,
      Estado: apt.status,
    },
    items: [
      {
        code: apt.code,
        description: `${apt.serviceName}${apt.notes ? ` — Observaciones: ${apt.notes}` : ''}`,
        quantity: 1,
        unit_price: 0,
        tax_pct: 0,
        subtotal: 0,
      },
    ],
    grand_total: 0,
    notes: 'Por favor presentarse 10 minutos antes de la hora asignada.',
  };
}

export function buildAgendaCsvData(appointments: readonly Appointment[]): {
  readonly filename: string;
  readonly headers: string[];
  readonly rows: string[][];
} {
  const stamp = new Date().toISOString().slice(0, 10);
  return {
    filename: `agenda_citas_${stamp}.csv`,
    headers: [
      'Codigo',
      'Fecha Hora',
      'Cliente',
      'Documento',
      'Telefono',
      'Profesional',
      'Especialidad',
      'Servicio',
      'Estado',
    ],
    rows: appointments.map((a) => [
      a.code,
      a.dateTime,
      a.customerName,
      a.customerNit,
      a.customerPhone,
      a.resourceName,
      a.resourceSpecialty,
      a.serviceName,
      a.status,
    ]),
  };
}
