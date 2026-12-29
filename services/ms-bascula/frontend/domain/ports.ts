import type {
  BasculaSnapshot,
  CargoRoute,
  Carrier,
  CreateCarrierInput,
  CreateDriverInput,
  CreateRouteInput,
  CreateVehicleInput,
  Driver,
  EmitTicketInput,
  HeavyVehicle,
  ScaleTicket,
} from './models';

export interface BasculaRepository {
  readonly fetchAll: () => Promise<BasculaSnapshot>;
  readonly emitTicket: (input: EmitTicketInput) => Promise<ScaleTicket>;
  readonly createVehicle: (input: CreateVehicleInput) => Promise<HeavyVehicle>;
  readonly createDriver: (input: CreateDriverInput) => Promise<Driver>;
  readonly createCarrier: (input: CreateCarrierInput) => Promise<Carrier>;
  readonly createRoute: (input: CreateRouteInput) => Promise<CargoRoute>;
}
