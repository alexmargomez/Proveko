import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type { BasculaRepository } from '../domain/ports';
import {
  mapBasculaSnapshot,
  mapCarrierDto,
  mapDriverDto,
  mapRouteDto,
  mapTicketDto,
  mapVehicleDto,
  type BasculaAllDto,
  type CreatedCarrierDto,
  type CreatedDriverDto,
  type CreatedRouteDto,
  type CreatedTicketDto,
  type CreatedVehicleDto,
} from './mappers';

const BASCULA_API_PREFIX = '/api/v1/bascula';

export function createHttpBasculaRepository(baseTransport: HttpTransport): BasculaRepository {
  const http = createScopedTransport(baseTransport, BASCULA_API_PREFIX);

  return {
    async fetchAll() {
      const dto = await http.apiGet<BasculaAllDto>('/all');
      return mapBasculaSnapshot(dto);
    },

    async emitTicket(input) {
      const res = await http.apiPost<CreatedTicketDto>('/tickets', input);
      return mapTicketDto(res.ticket);
    },

    async createVehicle(input) {
      const res = await http.apiPost<CreatedVehicleDto>('/vehicles', input);
      return mapVehicleDto(res.vehicle);
    },

    async createDriver(input) {
      const res = await http.apiPost<CreatedDriverDto>('/drivers', input);
      return mapDriverDto(res.driver);
    },

    async createCarrier(input) {
      const res = await http.apiPost<CreatedCarrierDto>('/carriers', input);
      return mapCarrierDto(res.carrier);
    },

    async createRoute(input) {
      const res = await http.apiPost<CreatedRouteDto>('/routes', input);
      return mapRouteDto(res.route);
    },
  };
}
