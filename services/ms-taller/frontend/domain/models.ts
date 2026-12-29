export interface Vehicle {
  readonly id: string;
  readonly plate: string;
  readonly brand: string;
  readonly vehicleType: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly currentKm: number;
  readonly nextOilKm: number;
  readonly nextOilChangeKm: number;
  readonly soatExpiry: string;
}

export interface Worker {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly docNumber: string;
  readonly specialty: string;
  readonly commissionPct: number;
  readonly phone: string;
  readonly totalDayGross: number;
}

export interface WorkOrder {
  readonly id: string;
  readonly createdAt: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly vehicleId: string;
  readonly plate: string;
  readonly vehicleBrand: string;
  readonly currentKm: number;
  readonly nextOilKm: number;
  readonly workerId: string;
  readonly workerName: string;
  readonly status: string;
  readonly serviceDesc: string;
  readonly totalEstimated: number;
}

export interface SettlementRecord {
  readonly id: string;
  readonly date: string;
  readonly workerId: string;
  readonly workerName: string;
  readonly grossLabor: number;
  readonly commissionPct: number;
  readonly technicianPayout: number;
  readonly companyRetention: number;
}

export interface CustomerOption {
  readonly id: string;
  readonly name: string;
  readonly nit: string;
  readonly phone?: string;
}

export interface TallerState {
  readonly nextOrderCode: string;
  readonly nextWorkerCode: string;
  readonly nextVehicleCode: string;
  readonly orders: readonly WorkOrder[];
  readonly workers: readonly Worker[];
  readonly settlements: readonly SettlementRecord[];
  readonly vehicles: readonly Vehicle[];
}

export type OrderBayKey = 'recepcion' | 'diagnostico' | 'reparacion' | 'entrega';
export type ProcessSubStage = 'diagnostico' | 'reparacion';
export type OrderIntakeType = 'preventivo' | 'correctivo' | 'peritaje';
export type DisplayMode = 'board' | 'table';

export const VALID_MODULES = ['tablero_ordenes', 'hoja_vida_vehiculos', 'comisiones_tecnicos'] as const;
export type TallerModuleKey = (typeof VALID_MODULES)[number];

export interface OrderProcessStep {
  step: number;
  label: string;
  status: 'done' | 'active' | 'pending';
}

export interface SoatStatus {
  readonly label: string;
  readonly tone: 'emerald' | 'amber' | 'rose';
  readonly isAlert: boolean;
}

export interface OilHealthStatus {
  readonly kmRemaining: number;
  readonly oilLifePct: number;
  readonly oilTone: 'emerald' | 'amber' | 'rose';
  readonly hasAlert: boolean;
}

export interface BayCounts {
  readonly recepcion: number;
  readonly diagnostico: number;
  readonly reparacion: number;
  readonly entrega: number;
  readonly entregadas: number;
}

export interface VehicleFormDraft {
  readonly plate: string;
  readonly brand: string;
  readonly vehicleType: string;
  readonly customerName: string;
  readonly customerId: string;
  readonly currentKm: string;
  readonly soatExpiry: string;
}

export interface CreateVehicleInput {
  readonly plate: string;
  readonly brand: string;
  readonly vehicleType: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly currentKm: number;
  readonly soatExpiry: string;
}

export interface OrderFormDraft {
  readonly intakeType: OrderIntakeType;
  readonly vehicleId: string;
  readonly workerId: string;
  readonly customerId: string;
  readonly ownerNameOverride: string;
  readonly currentKm: string;
  readonly serviceDesc: string;
  readonly totalEstimated: string;
  readonly correctiveSystem: string;
  readonly diagnosticScope: string;
  readonly reportedSymptom: string;
}

export interface CreateOrderInput {
  readonly customerId: string;
  readonly customerName: string;
  readonly vehicleId: string;
  readonly workerId: string;
  readonly currentKm: number;
  readonly serviceDesc: string;
  readonly totalEstimated: number;
}

export interface WorkerFormDraft {
  readonly name: string;
  readonly docNumber: string;
  readonly specialty: string;
  readonly commissionPct: string;
  readonly phone: string;
}

export interface CreateWorkerInput {
  readonly name: string;
  readonly docNumber: string;
  readonly specialty: string;
  readonly commissionPct: number;
  readonly phone: string;
}

export interface TypeCardSpec {
  readonly key: string;
  readonly icon: string;
  readonly title: string;
  readonly description: string;
  readonly badge?: string;
}

export interface SelectOptionSpec {
  readonly value: string;
  readonly label: string;
}

export interface PreventivePackageSpec {
  readonly label: string;
  readonly desc: string;
  readonly amount: string;
}

export const EMPTY_TALLER_STATE: TallerState = {
  nextOrderCode: 'OT-706',
  nextWorkerCode: 'TEC-106',
  nextVehicleCode: 'VEH-204',
  orders: [],
  workers: [],
  settlements: [],
  vehicles: [],
};

export const VEHICLE_TYPE_CARDS: TypeCardSpec[] = [
  {
    key: 'Automóvil',
    icon: '🚗',
    title: 'Automóvil / Sedán',
    description: 'Vehículo liviano particular o ejecutivo de pasajeros.',
  },
  {
    key: 'Camioneta',
    icon: '🚙',
    title: 'Camioneta / SUV',
    description: 'Campero, pick-up doble cabina o SUV multipropósito.',
  },
  {
    key: 'Motocicleta',
    icon: '🏍️',
    title: 'Motocicleta',
    description: 'Dos ruedas urbano, touring o alto cilindraje.',
  },
  {
    key: 'Utilitario / Carga',
    icon: '🚚',
    title: 'Utilitario / Carga',
    description: 'Furgón, van comercial o camión liviano de flota.',
  },
];

export const VEHICLE_TYPE_OPTIONS: SelectOptionSpec[] = [
  { value: 'Automóvil', label: 'Automóvil' },
  { value: 'Camioneta', label: 'Camioneta / SUV' },
  { value: 'Motocicleta', label: 'Motocicleta' },
  { value: 'Utilitario / Carga', label: 'Utilitario / Carga' },
];

export const ORDER_INTAKE_TYPES: TypeCardSpec[] = [
  {
    key: 'preventivo',
    icon: '🔧',
    title: 'Mantenimiento Preventivo',
    description: 'Cambio de aceite, filtros, fluidos, alineación y sincronización por kilometraje.',
    badge: 'Rápido',
  },
  {
    key: 'correctivo',
    icon: '⚙️',
    title: 'Reparación Mecánica Correctiva',
    description: 'Intervención de frenos, suspensión, embrague, motor o sistema eléctrico con repuestos.',
    badge: 'Taller',
  },
  {
    key: 'peritaje',
    icon: '🔍',
    title: 'Diagnóstico / Peritaje',
    description: 'Escáner electrónico OBD-II, prueba de compresión e inspección multipunto.',
    badge: 'Escáner',
  },
];

export const CORRECTIVE_SYSTEM_OPTIONS: SelectOptionSpec[] = [
  { value: 'Sistema de Frenos y ABS', label: 'Sistema de Frenos y ABS' },
  { value: 'Suspensión y Dirección', label: 'Suspensión y Dirección' },
  { value: 'Motor, Distribución y Refrigeración', label: 'Motor, Distribución y Refrigeración' },
  { value: 'Transmisión y Embrague', label: 'Transmisión y Embrague' },
  { value: 'Inyección Electrónica y Sensores', label: 'Inyección Electrónica y Sensores' },
  { value: 'Aire Acondicionado y Eléctrico', label: 'Aire Acondicionado y Eléctrico' },
];

export const DIAGNOSTIC_SCOPE_OPTIONS: SelectOptionSpec[] = [
  { value: 'Escáner Electrónico OBD-II + Códigos DTC', label: 'Escáner Electrónico OBD-II + Códigos DTC' },
  { value: 'Peritaje Integral Compra-Venta (60 puntos)', label: 'Peritaje Integral Compra-Venta (60 puntos)' },
  { value: 'Prueba de Compresión, Fugas y Ruta', label: 'Prueba de Compresión, Fugas y Ruta' },
];

export const PREVENTIVE_PACKAGES: readonly PreventivePackageSpec[] = [
  {
    label: '🛢️ Cambio Aceite Sintético + Filtro',
    desc: 'Cambio de aceite sintético 5W-30, filtro de aceite y revisión de niveles',
    amount: '210000',
  },
  {
    label: '🔩 Mantenimiento 10.000 km',
    desc: 'Cambio de aceite, filtros de aire/cabina, rotación y balanceo de llantas',
    amount: '340000',
  },
  {
    label: '⚡ Sincronización e Inyectores',
    desc: 'Lavado ultrasónico de inyectores, cambio de bujías y cuerpo de aceleración',
    amount: '285000',
  },
];
