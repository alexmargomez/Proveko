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
} from '../domain/models';
import type { BasculaRepository } from '../domain/ports';

export interface BasculaActions {
  readonly loadSnapshot: () => Promise<BasculaSnapshot>;
  readonly emitTicket: (input: EmitTicketInput) => Promise<ScaleTicket>;
  readonly createVehicle: (input: CreateVehicleInput) => Promise<HeavyVehicle>;
  readonly createDriver: (input: CreateDriverInput) => Promise<Driver>;
  readonly createCarrier: (input: CreateCarrierInput) => Promise<Carrier>;
  readonly createRoute: (input: CreateRouteInput) => Promise<CargoRoute>;
}

export function createBasculaActions(repository: BasculaRepository): BasculaActions {
  return {
    loadSnapshot: () => repository.fetchAll(),

    emitTicket: (input) =>
      repository.emitTicket({
        vehicleId: input.vehicleId,
        driverId: input.driverId,
        carrierId: input.carrierId,
        cargoId: input.cargoId,
        grossKg: Number.isFinite(input.grossKg) ? input.grossKg : 0,
        tareKg: Number.isFinite(input.tareKg) ? input.tareKg : 0,
      }),

    createVehicle: (input) =>
      repository.createVehicle({
        plate: input.plate.trim().toUpperCase(),
        brand: input.brand.trim(),
        axleConfig: input.axleConfig,
        referenceTareKg: Number.isFinite(input.referenceTareKg) ? input.referenceTareKg : 0,
      }),

    createDriver: (input) =>
      repository.createDriver({
        name: input.name.trim(),
        docNumber: input.docNumber.trim(),
        licenseCategory: input.licenseCategory,
        phone: input.phone.trim(),
      }),

    createCarrier: (input) =>
      repository.createCarrier({
        name: input.name.trim(),
        nit: input.nit.trim(),
        city: input.city.trim(),
        phone: input.phone.trim(),
      }),

    createRoute: (input) =>
      repository.createRoute({
        description: input.description.trim(),
        origin: input.origin.trim(),
        destination: input.destination.trim(),
      }),
  };
}
