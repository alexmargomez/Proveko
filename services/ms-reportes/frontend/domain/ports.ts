import type {
  AllModulesDataset,
  CreateSnapshotInput,
  ExecutiveReportState,
  ExecutiveSnapshot,
} from './models';

export interface ReportesRepository {
  loadExecutiveState(): Promise<ExecutiveReportState>;
  loadConsolidatedDataset(): Promise<AllModulesDataset>;
  createSnapshot(input: CreateSnapshotInput): Promise<ExecutiveSnapshot>;
}
