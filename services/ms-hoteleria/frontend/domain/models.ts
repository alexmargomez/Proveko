export interface RoomCharge {
  readonly id: string;
  readonly checkInCode: string;
  readonly concept: string;
  readonly amount: number;
  readonly date: string;
}

export interface HotelRoom {
  readonly id: string;
  readonly roomNumber: string;
  readonly roomType: string;
  readonly floor: string;
  readonly nightlyRate: number;
  readonly status: string;
  readonly checkInCode: string;
  readonly guestId: string;
  readonly guestName: string;
  readonly guestDoc: string;
  readonly checkInDate: string;
  readonly nights: number;
  readonly extrasTotal: number;
  readonly charges: RoomCharge[];
}

export interface GuestOption {
  readonly id: string;
  readonly name: string;
  readonly nit: string;
  readonly phone?: string;
}

export interface StayHistoryRecord {
  readonly id: string;
  readonly checkInCode: string;
  readonly roomId: string;
  readonly roomNumber: string;
  readonly roomType: string;
  readonly floor: string;
  readonly guestId: string;
  readonly guestName: string;
  readonly guestDoc: string;
  readonly checkInDate: string;
  readonly checkOutAt: string;
  readonly nights: number;
  readonly nightlyRate: number;
  readonly lodgingTotal: number;
  readonly extrasTotal: number;
  readonly grandTotal: number;
  readonly invoiceNumber: string;
  readonly charges: RoomCharge[];
}

export interface HotelSnapshot {
  readonly nextCheckInCode: string;
  readonly rooms: HotelRoom[];
  readonly stayHistory: StayHistoryRecord[];
}

export interface HotelLookups {
  readonly customers: GuestOption[];
}

export type GuestProfileType = 'ejecutivo' | 'familiar' | 'corporativo';

export const VALID_MODULES = [
  'recepcion_habitaciones',
  'tarifas_temporadas',
  'historial_estadias',
] as const;

export type HotelModuleKey = (typeof VALID_MODULES)[number];

export interface CreateRoomInput {
  readonly roomNumber: string;
  readonly roomType: string;
  readonly floor: string;
  readonly nightlyRate: number;
}

export interface CreateRoomDraft {
  readonly roomNumber: string;
  readonly roomType: string;
  readonly floor: string;
  readonly nightlyRate: string;
}

export interface CheckInInput {
  readonly roomId: string;
  readonly guestId: string;
  readonly guestName: string;
  readonly guestDoc: string;
  readonly nights: number;
}

export interface CheckInDraft {
  readonly selectedRoomId: string;
  readonly nights: string;
  readonly effectiveManualMode: boolean;
  readonly guestProfileType: GuestProfileType;
  readonly manualGuestName: string;
  readonly manualGuestDoc: string;
  readonly corporateCompanyRef: string;
  readonly selectedGuestId: string;
  readonly customers: readonly GuestOption[];
}

export interface AddExtraChargeInput {
  readonly concept: string;
  readonly amount: number;
}

export interface ExtraChargeDraft {
  readonly concept: string;
  readonly amount: string;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly input: T }
  | { readonly ok: false; readonly error: string };

export interface RoomStayStep {
  step: number;
  label: string;
  sublabel?: string;
  status: 'done' | 'active' | 'pending';
}

export interface SelectOptionItem {
  readonly value: string;
  readonly label: string;
}

export interface TypeCardItem {
  key: string;
  icon: string;
  title: string;
  description: string;
  badge?: string;
}

export interface ExtraChargePreset {
  readonly label: string;
  readonly concept: string;
  readonly amount: string;
}

export const ROOM_TYPE_OPTIONS: SelectOptionItem[] = [
  { value: 'Estándar Sencilla', label: 'Estándar Sencilla' },
  { value: 'Estándar Doble', label: 'Estándar Doble' },
  { value: 'Suite Ejecutiva Doble', label: 'Suite Ejecutiva Doble' },
  { value: 'Suite Presidencial / Familiar', label: 'Suite Presidencial / Familiar' },
];

export const ROOM_TYPE_CARDS: TypeCardItem[] = [
  {
    key: 'Estándar Sencilla',
    icon: '🛏️',
    title: 'Estándar Sencilla',
    description: 'Acomodación individual ejecutiva con escritorio y conectividad.',
  },
  {
    key: 'Estándar Doble',
    icon: '🛌',
    title: 'Estándar Doble',
    description: 'Acomodación doble versátil para parejas o compañeros de viaje.',
  },
  {
    key: 'Suite Ejecutiva Doble',
    icon: '✨',
    title: 'Suite Ejecutiva Doble',
    description: 'Suite amplia con sala de estar, minibar y servicio preferencial.',
  },
  {
    key: 'Suite Presidencial / Familiar',
    icon: '👑',
    title: 'Suite Presidencial / Familiar',
    description: 'Máxima capacidad y confort para estadías familiares o VIP.',
  },
];

export const RECEPTION_FLOOR_OPTIONS: SelectOptionItem[] = [
  { value: 'Piso 1', label: 'Piso 1' },
  { value: 'Piso 2', label: 'Piso 2' },
  { value: 'Piso 3', label: 'Piso 3' },
  { value: 'Piso 4 / Penthouse', label: 'Piso 4 / Penthouse' },
];

export const RATES_FLOOR_OPTIONS: SelectOptionItem[] = [
  { value: 'Piso 1', label: 'Piso 1' },
  { value: 'Piso 2', label: 'Piso 2' },
  { value: 'Piso 3', label: 'Piso 3' },
  { value: 'Zona Campestre', label: 'Zona Campestre' },
];

export const GUEST_TYPE_CARDS: TypeCardItem[] = [
  {
    key: 'ejecutivo',
    icon: '🧳',
    title: 'Huésped Ejecutivo / Individual',
    description: 'Registro ágil individual de negocios con control de viáticos y facturación inmediata.',
    badge: 'Express',
  },
  {
    key: 'familiar',
    icon: '👨‍👩‍👧',
    title: 'Estadía Familiar / Turística',
    description: 'Alojamiento vacacional o grupal con control de acompañantes y consumos de estadía.',
    badge: 'Turismo',
  },
  {
    key: 'corporativo',
    icon: '🏢',
    title: 'Convenio Corporativo',
    description: 'Reserva empresarial respaldada por NIT corporativo y estado de cuenta consolidado.',
    badge: 'Empresa',
  },
];

export const EXTRA_CHARGE_PRESETS: readonly ExtraChargePreset[] = [
  { label: 'Minibar ($25.000)', concept: 'Consumo Minibar Habitación', amount: '25000' },
  { label: 'Room Service ($42.000)', concept: 'Servicio Restaurante a la Habitación', amount: '42000' },
  { label: 'Lavandería ($30.000)', concept: 'Servicio de Lavandería Express', amount: '30000' },
];
