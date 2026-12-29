import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type {
  AgendaLookups,
  AgendaState,
  CreateAppointmentInput,
  CreateResourceInput,
  ProfResource,
} from '../domain/models';
import type { AgendaRepository } from '../domain/ports';
import {
  mapAgendaAllDto,
  mapAgendaLookupsDto,
  type AgendaAllDto,
  type AgendaLookupsDto,
  type CreateResourceResponseDto,
} from './mappers';

const AGENDA_API_PREFIX = '/api/v1/agenda';

export function createHttpAgendaRepository(baseTransport: HttpTransport): AgendaRepository {
  const scoped = createScopedTransport(baseTransport, AGENDA_API_PREFIX);

  return {
    async getAll(): Promise<AgendaState> {
      const dto = await scoped.apiGet<AgendaAllDto>('/all');
      return mapAgendaAllDto(dto);
    },

    async getLookups(): Promise<AgendaLookups> {
      const dto = await scoped.apiGet<AgendaLookupsDto>('/lookups');
      return mapAgendaLookupsDto(dto);
    },

    async createResource(input: CreateResourceInput): Promise<ProfResource | null> {
      const resp = await scoped.apiPost<CreateResourceResponseDto>('/resources', input);
      return resp?.resource || null;
    },

    async createAppointment(input: CreateAppointmentInput): Promise<void> {
      await scoped.apiPost('/appointments', input);
    },

    async deleteAppointment(appointmentId: string): Promise<void> {
      await scoped.apiDelete(`/appointments/${encodeURIComponent(appointmentId)}`);
    },
  };
}
