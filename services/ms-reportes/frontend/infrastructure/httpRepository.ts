import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type {
  AllModulesDataset,
  CreateSnapshotInput,
  ExecutiveReportState,
  ExecutiveSnapshot,
} from '../domain/models';
import type { ReportesRepository } from '../domain/ports';
import {
  mapConsolidatedDto,
  mapExecutiveDto,
  type ConsolidatedApiDto,
  type CreateSnapshotResponseDto,
  type ExecutiveApiDto,
} from './mappers';

const REPORTES_API_PREFIX = '/api/v1/reportes';

export function createHttpReportesRepository(baseTransport: HttpTransport): ReportesRepository {
  const scoped = createScopedTransport(baseTransport, REPORTES_API_PREFIX);

  return {
    async loadExecutiveState(): Promise<ExecutiveReportState> {
      const dto = await scoped.apiGet<ExecutiveApiDto>('/executive');
      return mapExecutiveDto(dto);
    },

    async loadConsolidatedDataset(): Promise<AllModulesDataset> {
      const dto = await scoped.apiGet<ConsolidatedApiDto>('/consolidated');
      return mapConsolidatedDto(dto);
    },

    async createSnapshot(input: CreateSnapshotInput): Promise<ExecutiveSnapshot> {
      const res = await scoped.apiPost<CreateSnapshotResponseDto>('/snapshots', input);
      return res.snapshot;
    },
  };
}
