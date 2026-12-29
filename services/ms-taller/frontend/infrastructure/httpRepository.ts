import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type {
  CreateOrderInput,
  CreateVehicleInput,
  CreateWorkerInput,
  CustomerOption,
  SettlementRecord,
  TallerState,
  Vehicle,
  WorkOrder,
  Worker,
} from '../domain/models';
import type { TallerRepository } from '../domain/ports';
import {
  mapLookupsCustomersDto,
  mapSettlementDto,
  mapTallerStateDto,
  mapVehicleDto,
  mapWorkOrderDto,
  mapWorkerDto,
  type CreateOrderResponseDto,
  type CreateVehicleResponseDto,
  type CreateWorkerResponseDto,
  type SettleWorkerResponseDto,
  type TallerLookupsDto,
  type TallerStateDto,
} from './mappers';

const TALLER_API_PREFIX = '/api/v1/taller';

export function createHttpTallerRepository(baseTransport: HttpTransport): TallerRepository {
  const scoped = createScopedTransport(baseTransport, TALLER_API_PREFIX);

  return {
    async getState(): Promise<TallerState> {
      const dto = await scoped.apiGet<TallerStateDto>('/all');
      return mapTallerStateDto(dto);
    },

    async getCustomerLookups(): Promise<CustomerOption[]> {
      const dto = await scoped.apiGet<TallerLookupsDto>('/lookups');
      return mapLookupsCustomersDto(dto);
    },

    async createVehicle(input: CreateVehicleInput): Promise<Vehicle> {
      const res = await scoped.apiPost<CreateVehicleResponseDto>('/vehicles', input);
      return mapVehicleDto(res.vehicle);
    },

    async deleteVehicle(vehicleId: string): Promise<void> {
      await scoped.apiDelete(`/vehicles/${encodeURIComponent(vehicleId)}`);
    },

    async createOrder(input: CreateOrderInput): Promise<WorkOrder> {
      const res = await scoped.apiPost<CreateOrderResponseDto>('/orders', input);
      return mapWorkOrderDto(res.order);
    },

    async advanceOrderStage(orderId: string, status: string): Promise<void> {
      await scoped.apiPost(`/orders/${encodeURIComponent(orderId)}/stage`, { status });
    },

    async createWorker(input: CreateWorkerInput): Promise<Worker> {
      const res = await scoped.apiPost<CreateWorkerResponseDto>('/workers', input);
      return mapWorkerDto(res.worker);
    },

    async settleWorker(workerId: string): Promise<SettlementRecord> {
      const res = await scoped.apiPost<SettleWorkerResponseDto>(
        `/workers/${encodeURIComponent(workerId)}/settle`,
        {}
      );
      return mapSettlementDto(res.settlement);
    },
  };
}
