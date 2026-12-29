export interface ProfResource {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly specialty: string;
  readonly phone: string;
  readonly active: boolean;
  readonly createdAt: string;
}

export interface Appointment {
  readonly id: string;
  readonly code: string;
  readonly resourceId: string;
  readonly resourceName: string;
  readonly resourceSpecialty: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly customerNit: string;
  readonly customerPhone: string;
  readonly dateTime: string;
  readonly serviceName: string;
  readonly notes: string;
  readonly status: string;
  readonly createdAt: string;
}

export interface ExternalCustomerItem {
  readonly id: string;
  readonly name: string;
  readonly nit: string;
  readonly phone?: string;
}

export interface AgendaState {
  readonly nextCode: string;
  readonly nextResourceCode: string;
  readonly resources: ProfResource[];
  readonly appointments: Appointment[];
}

export interface AgendaLookups {
  readonly customers: ExternalCustomerItem[];
}

export type AppointmentModalType = 'valoracion' | 'procedimiento' | 'recurso';
export type TimePillFilter = 'ALL' | 'TODAY' | 'UPCOMING';
export type AgendaDisplayMode = 'board' | 'table';

export interface AppointmentTypeCard {
  readonly key: AppointmentModalType;
  readonly icon: string;
  readonly title: string;
  readonly description: string;
  readonly badge: string;
}

export interface QuickServicePreset {
  readonly label: string;
  readonly service: string;
  readonly note: string;
}

export interface CreateResourceDraft {
  readonly name: string;
  readonly specialty: string;
  readonly phone: string;
}

export interface CreateResourceInput {
  readonly name: string;
  readonly specialty: string;
  readonly phone: string;
}

export interface ScheduleAppointmentDraft {
  readonly resourceId: string;
  readonly customerId: string;
  readonly manualCustomerName: string;
  readonly manualCustomerNit: string;
  readonly manualCustomerPhone: string;
  readonly dateTime: string;
  readonly serviceName: string;
  readonly notes: string;
}

export interface CreateAppointmentInput {
  readonly resourceId: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly customerNit: string;
  readonly customerPhone: string;
  readonly dateTime: string;
  readonly serviceName: string;
  readonly notes: string;
}

export interface AgendaFilterState {
  readonly timePillFilter: TimePillFilter;
  readonly resourceFilter: string;
  readonly searchQuery: string;
  readonly todayPrefix: string;
}

export interface ResourceOccupancyItem {
  readonly resource: ProfResource;
  readonly todayCount: number;
  readonly totalCount: number;
  readonly loadPct: number;
}

export interface AppointmentStepNode {
  readonly step: number;
  readonly label: string;
  readonly status: 'done' | 'active' | 'pending';
}

export const DEFAULT_NEXT_CODE = 'CIT-602';
export const DEFAULT_NEXT_RESOURCE_CODE = 'RES-103';
export const DEFAULT_RESOURCE_SPECIALTY = 'Consultoría Especializada';
export const DAILY_SLOT_TARGET = 8;

export const APPOINTMENT_TYPE_CARDS: AppointmentTypeCard[] = [
  {
    key: 'valoracion',
    icon: '🩺',
    title: 'Consulta / Valoración Individual',
    description: 'Atención personalizada con especialista, control periódico o asesoría profesional.',
    badge: 'Consulta',
  },
  {
    key: 'procedimiento',
    icon: '⚡',
    title: 'Procedimiento Especializado',
    description: 'Intervención programada, sesión terapéutica o diagnóstico con indicaciones previas.',
    badge: 'Especial',
  },
  {
    key: 'recurso',
    icon: '🏛️',
    title: 'Reserva de Sala o Recurso',
    description: 'Bloqueo programado de consultorio, sala ejecutiva o equipamiento técnico.',
    badge: 'Espacio',
  },
];

export const QUICK_SERVICES_BY_TYPE: Record<AppointmentModalType, QuickServicePreset[]> = {
  valoracion: [
    {
      label: '🩺 Valoración Inicial',
      service: 'Consulta de Valoración Inicial Especializada',
      note: 'Asistir 10 minutos antes con documento de identidad',
    },
    {
      label: '📋 Control y Seguimiento',
      service: 'Cita de Control y Revisión de Resultados',
      note: 'Traer soportes o estudios previos',
    },
    {
      label: '💼 Asesoría Ejecutiva',
      service: 'Sesión de Consultoría Personalizada',
      note: 'Revisión integral de caso',
    },
  ],
  procedimiento: [
    {
      label: '⚡ Sesión Especializada',
      service: 'Procedimiento Ambulatorio Programado',
      note: 'Confirmar preparación previa 24h antes',
    },
    {
      label: '🔬 Examen Diagnóstico',
      service: 'Toma de Estudio / Diagnóstico Técnico',
      note: 'Seguir protocolo de preparación indicado',
    },
    {
      label: '💆 Terapia Integral',
      service: 'Sesión de Rehabilitación / Tratamiento',
      note: 'Asistir con ropa cómoda',
    },
  ],
  recurso: [
    {
      label: '🏛️ Reserva Consultorio',
      service: 'Reserva Operativa de Consultorio / Cabina',
      note: 'Alistamiento de instrumental incluido',
    },
    {
      label: '🖥️ Sala de Juntas / Equipos',
      service: 'Asignación de Sala Técnica y Equipos',
      note: 'Verificar disponibilidad de conectividad',
    },
  ],
};
