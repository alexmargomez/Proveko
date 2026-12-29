import {
  EMPTY_DATASET,
  type AllModulesDataset,
  type CreateSnapshotInput,
  type ExecutiveReportState,
  type ExecutiveSnapshot,
  type FinancialSummary,
} from '../domain/models';
import type { ReportesRepository } from '../domain/ports';

export interface ReportesOverviewResult {
  executive: ExecutiveReportState | null;
  dataset: AllModulesDataset;
}

export async function loadReportesOverview(
  repository: ReportesRepository
): Promise<ReportesOverviewResult> {
  const [execRes, consolidatedRes] = await Promise.allSettled([
    repository.loadExecutiveState(),
    repository.loadConsolidatedDataset(),
  ]);

  return {
    executive: execRes.status === 'fulfilled' ? execRes.value : null,
    dataset: consolidatedRes.status === 'fulfilled' ? consolidatedRes.value : EMPTY_DATASET,
  };
}

export async function createExecutiveSnapshot(
  repository: ReportesRepository,
  summary: FinancialSummary,
  notes: string
): Promise<ExecutiveSnapshot> {
  const payload: CreateSnapshotInput = {
    totalSales: summary.totalSales,
    totalCollected: summary.totalCollected,
    totalPendingReceivables: summary.totalPendingReceivables,
    totalExpenses: summary.totalExpenses,
    netOperatingProfit: summary.netOperatingProfit,
    inventoryCostValue: summary.inventoryCostValue,
    inventorySaleValue: summary.inventorySaleValue,
    lowStockCount: summary.lowStockCount,
    customersCount: summary.customersCount,
    notes: notes.trim() || 'Corte ejecutivo consolidado',
  };
  return repository.createSnapshot(payload);
}
