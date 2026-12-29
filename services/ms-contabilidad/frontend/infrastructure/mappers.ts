import {
  EMPTY_EXOGENA_DRAFT,
  EMPTY_FINANCIAL_SUMMARY,
  type AccountBalance,
  type AccountingVoucher,
  type ClosedPeriod,
  type ContabilidadLookups,
  type ContabilidadSnapshot,
  type DaneMunicipality,
  type ExogenaPackageDraft,
  type FinancialStatementsSummary,
  type PucAccount,
  type RemoteCustomer,
  type RemoteEmployee,
  type TaxRetention,
  type WorkingPaper,
} from '../domain/models';

export interface ContabilidadAllDto {
  ok?: boolean;
  nextCode?: string;
  nextVoucherCode?: string;
  nextRetentionCode?: string;
  nextPaperCode?: string;
  defaultUvt?: number;
  defaultSmmlv?: number;
  pucAccounts?: PucAccount[];
  vouchers?: AccountingVoucher[];
  balances?: AccountBalance[];
  financialStatements?: FinancialStatementsSummary;
  retentions?: TaxRetention[];
  workingPapers?: WorkingPaper[];
  closedPeriods?: ClosedPeriod[];
  exogenaDraft?: ExogenaPackageDraft;
  daneMunicipalities?: DaneMunicipality[];
}

export interface ContabilidadLookupsDto {
  ok?: boolean;
  customers?: RemoteCustomer[];
  employees?: RemoteEmployee[];
}

export function mapContabilidadSnapshot(dto: ContabilidadAllDto): ContabilidadSnapshot {
  return {
    nextVoucherCode: dto.nextVoucherCode || dto.nextCode || 'CMP-901',
    nextRetentionCode: dto.nextRetentionCode || 'RET-401',
    defaultUvt: dto.defaultUvt && dto.defaultUvt > 0 ? dto.defaultUvt : 49799,
    defaultSmmlv: dto.defaultSmmlv && dto.defaultSmmlv > 0 ? dto.defaultSmmlv : 1423500,
    pucAccounts: Array.isArray(dto.pucAccounts) ? dto.pucAccounts : [],
    vouchers: Array.isArray(dto.vouchers) ? dto.vouchers : [],
    balances: Array.isArray(dto.balances) ? dto.balances : [],
    financialStatements: dto.financialStatements || EMPTY_FINANCIAL_SUMMARY,
    retentions: Array.isArray(dto.retentions) ? dto.retentions : [],
    workingPapers: Array.isArray(dto.workingPapers) ? dto.workingPapers : [],
    closedPeriods: Array.isArray(dto.closedPeriods) ? dto.closedPeriods : [],
    exogenaDraft: dto.exogenaDraft || EMPTY_EXOGENA_DRAFT,
    daneMunicipalities: Array.isArray(dto.daneMunicipalities) ? dto.daneMunicipalities : [],
  };
}

export function mapContabilidadLookups(dto: ContabilidadLookupsDto): ContabilidadLookups {
  return {
    customers: Array.isArray(dto.customers) ? dto.customers : [],
    employees: Array.isArray(dto.employees) ? dto.employees : [],
  };
}
