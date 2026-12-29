import type {
  CustomerOption,
  SettlementRecord,
  TallerState,
  Vehicle,
  WorkOrder,
  Worker,
} from '../domain/models';

export interface VehicleDto {
  id?: string;
  plate?: string;
  brand?: string;
  vehicleType?: string;
  customerId?: string;
  customerName?: string;
  currentKm?: number;
  nextOilKm?: number;
  nextOilChangeKm?: number;
  soatExpiry?: string;
}

export interface WorkerDto {
  id?: string;
  code?: string;
  name?: string;
  docNumber?: string;
  specialty?: string;
  commissionPct?: number;
  phone?: string;
  totalDayGross?: number;
}

export interface WorkOrderDto {
  id?: string;
  createdAt?: string;
  customerId?: string;
  customerName?: string;
  vehicleId?: string;
  plate?: string;
  vehicleBrand?: string;
  currentKm?: number;
  nextOilKm?: number;
  workerId?: string;
  workerName?: string;
  status?: string;
  serviceDesc?: string;
  totalEstimated?: number;
}

export interface SettlementRecordDto {
  id?: string;
  date?: string;
  workerId?: string;
  workerName?: string;
  grossLabor?: number;
  commissionPct?: number;
  technicianPayout?: number;
  companyRetention?: number;
}

export interface CustomerOptionDto {
  id?: string;
  name?: string;
  nit?: string;
  phone?: string;
}

export interface TallerStateDto {
  ok?: boolean;
  nextOrderCode?: string;
  nextWorkerCode?: string;
  nextVehicleCode?: string;
  orders?: WorkOrderDto[];
  workers?: WorkerDto[];
  settlements?: SettlementRecordDto[];
  vehicles?: VehicleDto[];
}

export interface TallerLookupsDto {
  ok?: boolean;
  customers?: CustomerOptionDto[];
}

export interface CreateVehicleResponseDto {
  vehicle: VehicleDto;
}

export interface CreateOrderResponseDto {
  order: WorkOrderDto;
}

export interface CreateWorkerResponseDto {
  worker: WorkerDto;
}

export interface SettleWorkerResponseDto {
  settlement: SettlementRecordDto;
}

export function mapVehicleDto(dto: VehicleDto): Vehicle {
  const currentKm = Number(dto.currentKm ?? 0);
  const nextOilKm = Number(dto.nextOilKm ?? dto.nextOilChangeKm ?? currentKm + 5000);
  return {
    id: dto.id ?? '',
    plate: dto.plate ?? '',
    brand: dto.brand ?? '',
    vehicleType: dto.vehicleType ?? 'Automóvil',
    customerId: dto.customerId ?? '',
    customerName: dto.customerName ?? '',
    currentKm,
    nextOilKm,
    nextOilChangeKm: Number(dto.nextOilChangeKm ?? nextOilKm),
    soatExpiry: dto.soatExpiry ?? '',
  };
}

export function mapWorkerDto(dto: WorkerDto): Worker {
  return {
    id: dto.id ?? '',
    code: dto.code ?? '',
    name: dto.name ?? '',
    docNumber: dto.docNumber ?? '',
    specialty: dto.specialty ?? '',
    commissionPct: Number(dto.commissionPct ?? 0),
    phone: dto.phone ?? '',
    totalDayGross: Number(dto.totalDayGross ?? 0),
  };
}

export function mapWorkOrderDto(dto: WorkOrderDto): WorkOrder {
  const currentKm = Number(dto.currentKm ?? 0);
  return {
    id: dto.id ?? '',
    createdAt: dto.createdAt ?? '',
    customerId: dto.customerId ?? '',
    customerName: dto.customerName ?? '',
    vehicleId: dto.vehicleId ?? '',
    plate: dto.plate ?? '',
    vehicleBrand: dto.vehicleBrand ?? '',
    currentKm,
    nextOilKm: Number(dto.nextOilKm ?? currentKm + 5000),
    workerId: dto.workerId ?? '',
    workerName: dto.workerName ?? '',
    status: dto.status ?? 'Recibido',
    serviceDesc: dto.serviceDesc ?? '',
    totalEstimated: Number(dto.totalEstimated ?? 0),
  };
}

export function mapSettlementDto(dto: SettlementRecordDto): SettlementRecord {
  return {
    id: dto.id ?? '',
    date: dto.date ?? '',
    workerId: dto.workerId ?? '',
    workerName: dto.workerName ?? '',
    grossLabor: Number(dto.grossLabor ?? 0),
    commissionPct: Number(dto.commissionPct ?? 0),
    technicianPayout: Number(dto.technicianPayout ?? 0),
    companyRetention: Number(dto.companyRetention ?? 0),
  };
}

export function mapCustomerDto(dto: CustomerOptionDto): CustomerOption {
  return {
    id: dto.id ?? '',
    name: dto.name ?? '',
    nit: dto.nit ?? '',
    phone: dto.phone,
  };
}

export function mapTallerStateDto(dto: TallerStateDto): TallerState {
  return {
    nextOrderCode: dto.nextOrderCode || 'OT-706',
    nextWorkerCode: dto.nextWorkerCode || 'TEC-106',
    nextVehicleCode: dto.nextVehicleCode || 'VEH-204',
    orders: Array.isArray(dto.orders) ? dto.orders.map(mapWorkOrderDto) : [],
    workers: Array.isArray(dto.workers) ? dto.workers.map(mapWorkerDto) : [],
    settlements: Array.isArray(dto.settlements) ? dto.settlements.map(mapSettlementDto) : [],
    vehicles: Array.isArray(dto.vehicles) ? dto.vehicles.map(mapVehicleDto) : [],
  };
}

export function mapLookupsCustomersDto(dto: TallerLookupsDto): CustomerOption[] {
  return Array.isArray(dto.customers) ? dto.customers.map(mapCustomerDto) : [];
}
