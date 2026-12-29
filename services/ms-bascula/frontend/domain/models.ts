export interface HeavyVehicle {
  readonly id: string;
  readonly code: string;
  readonly plate: string;
  readonly brand: string;
  readonly axleConfig: string;
  readonly referenceTareKg: number;
}

export interface Driver {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly docNumber: string;
  readonly licenseCategory: string;
  readonly phone: string;
}

export interface Carrier {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly nit: string;
  readonly city: string;
  readonly phone: string;
}

export interface CargoRoute {
  readonly id: string;
  readonly code: string;
  readonly description: string;
  readonly origin: string;
  readonly destination: string;
}

export interface ScaleTicket {
  readonly id: string;
  readonly date: string;
  readonly vehicleId: string;
  readonly plate: string;
  readonly driverId: string;
  readonly driverName: string;
  readonly carrierId: string;
  readonly carrierName: string;
  readonly cargoId: string;
  readonly cargoDesc: string;
  readonly grossKg: number;
  readonly tareKg: number;
  readonly netKg: number;
  readonly status: string;
}

export interface BasculaSnapshot {
  readonly ok: boolean;
  readonly nextTicketCode: string;
  readonly nextVehicleCode: string;
  readonly nextDriverCode: string;
  readonly nextCarrierCode: string;
  readonly nextRouteCode: string;
  readonly tickets: ScaleTicket[];
  readonly vehicles: HeavyVehicle[];
  readonly drivers: Driver[];
  readonly carriers: Carrier[];
  readonly routes: CargoRoute[];
}

export interface EmitTicketInput {
  readonly vehicleId: string;
  readonly driverId: string;
  readonly carrierId: string;
  readonly cargoId: string;
  readonly grossKg: number;
  readonly tareKg: number;
}

export interface CreateVehicleInput {
  readonly plate: string;
  readonly brand: string;
  readonly axleConfig: string;
  readonly referenceTareKg: number;
}

export interface CreateDriverInput {
  readonly name: string;
  readonly docNumber: string;
  readonly licenseCategory: string;
  readonly phone: string;
}

export interface CreateCarrierInput {
  readonly name: string;
  readonly nit: string;
  readonly city: string;
  readonly phone: string;
}

export interface CreateRouteInput {
  readonly description: string;
  readonly origin: string;
  readonly destination: string;
}

export type BasculaModuleKey = 'pesaje_camionero' | 'flota_conductores' | 'rutas_manifiestos';
export type AxleGroup = 'c2_rigido' | 'c3_dobletroque' | 'c3s_tractomula';
export type FleetEntityKind = 'vehicle' | 'driver' | 'carrier';
export type DisplayMode = 'board' | 'table';
export type FormOriginMode = 'modal' | 'studio';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export interface StudioCardSpec {
  readonly key: string;
  readonly icon: string;
  readonly title: string;
  readonly description: string;
  readonly badge: string;
}

export interface TicketPillTab {
  readonly key: string;
  readonly label: string;
  readonly count: number;
}

export interface RouteAggregate {
  readonly tripsCount: number;
  readonly totalNetKg: number;
}

export interface VehicleAggregate {
  readonly tripsCount: number;
  readonly totalNetKg: number;
}

export const VALID_MODULES: readonly BasculaModuleKey[] = [
  'pesaje_camionero',
  'flota_conductores',
  'rutas_manifiestos',
] as const;

export const AXLE_OPTIONS: SelectOption[] = [
  { value: 'C3S3 Tractocamión 6 Ejes', label: 'C3S3 Tractocamión 6 Ejes' },
  { value: 'C3S2 Dobletroque 5 Ejes', label: 'C3S2 Dobletroque 5 Ejes' },
  { value: 'C3 Volqueta Dobletroque', label: 'C3 Volqueta Dobletroque' },
  { value: 'C2 Camión Sencillo', label: 'C2 Camión Sencillo' },
];

export const AXLE_STUDIO_CARDS: StudioCardSpec[] = [
  {
    key: 'c2_rigido',
    icon: '🚚',
    title: 'Camión Rígido 2 Ejes',
    description: 'Configuración C2 para carga urbana y regional · Capacidad máx. 17.000 kg.',
    badge: 'C2 · 17t',
  },
  {
    key: 'c3_dobletroque',
    icon: '🚛',
    title: 'Doble Troque 3 Ejes',
    description: 'Volqueta pesada o camión rígido tándem C3 · Capacidad máx. 28.000 kg.',
    badge: 'C3 · 28t',
  },
  {
    key: 'c3s_tractomula',
    icon: '🚜',
    title: 'Tractomula 3S2 / 3S3',
    description: 'Tractocamión articulado de 5 y 6 ejes para granel pesado · Máx. 52.000 kg.',
    badge: '3S2/3S3 · 52t',
  },
];

export const FLEET_STUDIO_CARDS: StudioCardSpec[] = [
  {
    key: 'vehicle',
    icon: '🚛',
    title: 'Tractocamión / Vehículo Pesado',
    description: 'Vincula placa, marca, configuración de ejes y tara certificada de referencia.',
    badge: 'Flota',
  },
  {
    key: 'driver',
    icon: '🪪',
    title: 'Conductor de Carga Pesada',
    description: 'Registra operador con documento de identidad, categoría de licencia y contacto.',
    badge: 'Operador',
  },
  {
    key: 'carrier',
    icon: '🏢',
    title: 'Empresa Transportadora Aliada',
    description: 'Habilita razón social, NIT tributario y sede logística para manifiestos.',
    badge: 'NIT',
  },
];

export const LICENSE_OPTIONS: SelectOption[] = [
  { value: 'C3', label: 'C3 — Articulados Pesados' },
  { value: 'C2', label: 'C2 — Camiones Rígidos' },
  { value: 'C1', label: 'C1 — Servicio Público Liviano' },
];

export const ROUTE_COLORS: readonly string[] = [
  '#0284c7',
  '#10b981',
  '#8b5cf6',
  '#f59e0b',
  '#e11d48',
  '#0f172a',
];
