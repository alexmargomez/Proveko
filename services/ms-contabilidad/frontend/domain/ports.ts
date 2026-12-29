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
} from './models';

export interface ContabilidadRepository {
  readonly loadSnapshot: () => Promise<ContabilidadSnapshot>;
  readonly loadLookups: () => Promise<ContabilidadLookups>;
  readonly createPucAccount: (input: CreateAccountInput) => Promise<PucAccount>;
  readonly createVoucher: (input: CreateVoucherInput) => Promise<AccountingVoucher>;
  readonly closePeriod: (periodYm: string, notes: string) => Promise<void>;
  readonly reopenPeriod: (periodYm: string) => Promise<void>;
  readonly createRetention: (input: CreateRetentionInput) => Promise<TaxRetention>;
  readonly validateNit: (nit: string) => Promise<NitApiValidation>;
  readonly runUgppAudit: (input: UgppAuditInput) => Promise<UgppAuditResult>;
  readonly simulateRst: (input: RstSimulationInput) => Promise<RstSimulationResult>;
  readonly calculateSanction: (input: SanctionCalcInput) => Promise<SanctionCalcResult>;
  readonly saveWorkingPaper: (input: SaveWorkingPaperInput) => Promise<WorkingPaper>;
}
