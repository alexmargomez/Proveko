import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type {
  CreateEmployeeInput,
  CreatePayrollInput,
  Employee,
  NominaWorkspaceData,
} from '../domain/models';
import type { NominaRepository } from '../domain/ports';
import {
  mapEmployeeDto,
  mapNominaAllDto,
  type CreateEmployeeResponseDto,
  type NominaAllDto,
} from './mappers';

const NOMINA_API_PREFIX = '/api/v1/nomina';

export function createHttpNominaRepository(baseTransport: HttpTransport): NominaRepository {
  const scoped = createScopedTransport(baseTransport, NOMINA_API_PREFIX);

  return {
    async getAll(): Promise<NominaWorkspaceData> {
      const dto = await scoped.apiGet<NominaAllDto>('/all');
      return mapNominaAllDto(dto);
    },

    async createEmployee(input: CreateEmployeeInput): Promise<Employee> {
      const dto = await scoped.apiPost<CreateEmployeeResponseDto>('/employees', input);
      return mapEmployeeDto(dto.employee);
    },

    async createPayroll(input: CreatePayrollInput): Promise<void> {
      await scoped.apiPost('/payrolls', input);
    },
  };
}
