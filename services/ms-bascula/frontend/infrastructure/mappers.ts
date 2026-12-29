import type {
  BasculaSnapshot,
  CargoRoute,
  Carrier,
  Driver,
  HeavyVehicle,
  ScaleTicket,
} from '../domain/models';

export interface BasculaAllDto {
  readonly ok?: boolean;
  readonly nextTicketCode?: string;
  readonly nextVehicleCode?: string;
  readonly nextDriverCode?: string;
  readonly nextCarrierCode?: string;
  readonly nextRouteCode?: string;
  readonly tickets?: ScaleTicket[];
  readonly vehicles?: HeavyVehicle[];
  readonly drivers?: Driver[];
  readonly carriers?: Carrier[];
  readonly routes?: CargoRoute[];
}

export interface CreatedTicketDto {
  readonly ticket: ScaleTicket;
}

export interface CreatedVehicleDto {
  readonly vehicle: HeavyVehicle;
}

export interface CreatedDriverDto {
  readonly driver: Driver;
}

export interface CreatedCarrierDto {
  readonly carrier: Carrier;
}

export interface CreatedRouteDto {
  readonly route: CargoRoute;
}

export function mapVehicleDto(raw: HeavyVehicle): HeavyVehicle {
  return {
    id: raw.id || '',
    code: raw.code || '',
    plate: raw.plate || '',
    brand: raw.brand || '',
    axleConfig: raw.axleConfig || '',
    referenceTareKg: Number(raw.referenceTareKg || 0),
  };
}

export function mapDriverDto(raw: Driver): Driver {
  return {
    id: raw.id || '',
    code: raw.code || '',
    name: raw.name || '',
    docNumber: raw.docNumber || '',
    licenseCategory: raw.licenseCategory || '',
    phone: raw.phone || '',
  };
}

export function mapCarrierDto(raw: Carrier): Carrier {
  return {
    id: raw.id || '',
    code: raw.code || '',
    name: raw.name || '',
    nit: raw.nit || '',
    city: raw.city || '',
    phone: raw.phone || '',
  };
}

export function mapRouteDto(raw: CargoRoute): CargoRoute {
  return {
    id: raw.id || '',
    code: raw.code || '',
    description: raw.description || '',
    origin: raw.origin || '',
    destination: raw.destination || '',
  };
}

export function mapTicketDto(raw: ScaleTicket): ScaleTicket {
  return {
    id: raw.id || '',
    date: raw.date || '',
    vehicleId: raw.vehicleId || '',
    plate: raw.plate || '',
    driverId: raw.driverId || '',
    driverName: raw.driverName || '',
    carrierId: raw.carrierId || '',
    carrierName: raw.carrierName || '',
    cargoId: raw.cargoId || '',
    cargoDesc: raw.cargoDesc || '',
    grossKg: Number(raw.grossKg || 0),
    tareKg: Number(raw.tareKg || 0),
    netKg: Number(raw.netKg || 0),
    status: raw.status || '',
  };
}

export function mapBasculaSnapshot(dto: BasculaAllDto): BasculaSnapshot {
  return {
    ok: Boolean(dto.ok ?? true),
    nextTicketCode: dto.nextTicketCode || 'BAS-1006',
    nextVehicleCode: dto.nextVehicleCode || 'CAM-303',
    nextDriverCode: dto.nextDriverCode || 'COND-203',
    nextCarrierCode: dto.nextCarrierCode || 'TRN-403',
    nextRouteCode: dto.nextRouteCode || 'CAR-106',
    tickets: Array.isArray(dto.tickets) ? dto.tickets.map(mapTicketDto) : [],
    vehicles: Array.isArray(dto.vehicles) ? dto.vehicles.map(mapVehicleDto) : [],
    drivers: Array.isArray(dto.drivers) ? dto.drivers.map(mapDriverDto) : [],
    carriers: Array.isArray(dto.carriers) ? dto.carriers.map(mapCarrierDto) : [],
    routes: Array.isArray(dto.routes) ? dto.routes.map(mapRouteDto) : [],
  };
}
