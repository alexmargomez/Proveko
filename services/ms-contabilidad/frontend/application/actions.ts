import type {
  AccountingVoucher,
  ContabilidadLookups,
  ContabilidadSnapshot,
  CreateAccountInput,
  CreateRetentionInput,
  CreateVoucherInput,
  NitApiValidation,
  PucAccount,
  RstSimulationInput,
  RstSimulationResult,
  SanctionCalcInput,
  SanctionCalcResult,
  SaveWorkingPaperInput,
  TaxRetention,
  UgppAuditInput,
  UgppAuditResult,
  WorkingPaper,
} from '../domain/models';
import type { ContabilidadRepository } from '../domain/ports';
import { buildSuggestedPayrollVoucherInput } from '../domain/rules';

export interface WorkspaceLoadResult {
  snapshot: ContabilidadSnapshot;
  lookups: ContabilidadLookups;
}

export interface ContabilidadActions {
  readonly loadWorkspace: (shouldFetchLookups: boolean) => Promise<WorkspaceLoadResult>;
  readonly createPucAccount: (input: CreateAccountInput) => Promise<PucAccount>;
  readonly createVoucher: (input: CreateVoucherInput) => Promise<AccountingVoucher>;
  readonly closePeriod: (periodYm: string, notes: string) => Promise<void>;
  readonly reopenPeriod: (periodYm: string) => Promise<void>;
  readonly createRetention: (input: CreateRetentionInput) => Promise<TaxRetention>;
  readonly validateNit: (nit: string) => Promise<NitApiValidation>;
  readonly runUgppAudit: (input: UgppAuditInput) => Promise<UgppAuditResult>;
  readonly postSuggestedPayrollVoucher: (
    result: UgppAuditResult,
    accounts: PucAccount[]
  ) => Promise<AccountingVoucher>;
  readonly simulateRst: (input: RstSimulationInput) => Promise<RstSimulationResult>;
  readonly calculateSanction: (input: SanctionCalcInput) => Promise<SanctionCalcResult>;
  readonly saveWorkingPaper: (input: SaveWorkingPaperInput) => Promise<WorkingPaper>;
}

export function createContabilidadActions(repo: ContabilidadRepository): ContabilidadActions {
  return {
    async loadWorkspace(shouldFetchLookups: boolean): Promise<WorkspaceLoadResult> {
      const snapshot = await repo.loadSnapshot();
      let lookups: ContabilidadLookups = { customers: [], employees: [] };
      if (shouldFetchLookups) {
        try {
          lookups = await repo.loadLookups();
        } catch {
          lookups = { customers: [], employees: [] };
        }
      }
      return { snapshot, lookups };
    },
    createPucAccount: (input) => repo.createPucAccount(input),
    createVoucher: (input) => repo.createVoucher(input),
    closePeriod: (periodYm, notes) => repo.closePeriod(periodYm, notes),
    reopenPeriod: (periodYm) => repo.reopenPeriod(periodYm),
    createRetention: (input) => repo.createRetention(input),
    validateNit: (nit) => repo.validateNit(nit),
    runUgppAudit: (input) => repo.runUgppAudit(input),
    postSuggestedPayrollVoucher: (result, accounts) =>
      repo.createVoucher(buildSuggestedPayrollVoucherInput(result, accounts)),
    simulateRst: (input) => repo.simulateRst(input),
    calculateSanction: (input) => repo.calculateSanction(input),
    saveWorkingPaper: (input) => repo.saveWorkingPaper(input),
  };
}
