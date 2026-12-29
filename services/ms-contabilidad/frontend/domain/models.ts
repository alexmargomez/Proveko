import type {
  DaneMunicipality,
  ExogenaPackageDraft,
  TaxRetention,
  WorkingPaper,
} from './taxAndForensicModels';

export * from './taxAndForensicModels';

export const VALID_ACCOUNTING_MODULES = [
  'comprobantes_puc',
  'estados_financieros',
  'impuestos_retenciones',
  'exogena_ugpp',
  'planeacion_sanciones',
] as const;

export type AccountingModuleKey = (typeof VALID_ACCOUNTING_MODULES)[number];

export interface PucAccount {
  id: string;
  code: string;
  name: string;
  category: string;
  createdAt: string;
}

export interface VoucherLine {
  lineNumber: number;
  accountId: string;
  accountCode: string;
  accountName: string;
  thirdPartyName: string;
  thirdPartyNit: string;
  costCenter: string;
  description: string;
  debit: number;
  credit: number;
}

export interface DraftVoucherLine {
  draftId: string;
  accountId: string;
  thirdPartyName: string;
  thirdPartyNit: string;
  costCenter: string;
  description: string;
  debit: string;
  credit: string;
}

export interface AccountingVoucher {
  id: string;
  code: string;
  voucherType?: string;
  costCenter?: string;
  periodYm?: string;
  status?: string;
  createdBy?: string;
  debitAccountId: string;
  debitAccountCode: string;
  debitAccountName: string;
  creditAccountId: string;
  creditAccountCode: string;
  creditAccountName: string;
  thirdPartyId: string;
  thirdPartyName: string;
  thirdPartyNit: string;
  concept: string;
  amount: number;
  lines?: VoucherLine[];
  createdAt: string;
}

export interface AccountBalance {
  accountId: string;
  code: string;
  name: string;
  category: string;
  nature?: string;
  totalDebits: number;
  totalCredits: number;
  netBalance: number;
}

export interface FinancialStatementsSummary {
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  totalRevenue: number;
  totalCosts: number;
  grossProfit: number;
  totalExpenses: number;
  netIncome: number;
  totalDebits: number;
  totalCredits: number;
  equityPlusLiabilitiesAndNet: number;
  equationDifference: number;
  trialBalanceSquared: boolean;
  patrimonialEquationBalanced: boolean;
}

export interface ClosedPeriod {
  periodYm: string;
  notes: string;
  closedBy: string;
  closedAt: string;
}

export interface AuxiliaryLedgerRow {
  key: string;
  voucherCode: string;
  date: string;
  accountCode: string;
  accountName: string;
  thirdParty: string;
  nit: string;
  description: string;
  debit: number;
  credit: number;
}

export interface ContabilidadSnapshot {
  nextVoucherCode: string;
  nextRetentionCode: string;
  defaultUvt: number;
  defaultSmmlv: number;
  pucAccounts: PucAccount[];
  vouchers: AccountingVoucher[];
  balances: AccountBalance[];
  financialStatements: FinancialStatementsSummary;
  retentions: TaxRetention[];
  workingPapers: WorkingPaper[];
  closedPeriods: ClosedPeriod[];
  exogenaDraft: ExogenaPackageDraft;
  daneMunicipalities: DaneMunicipality[];
}

export interface CreateAccountInput {
  code: string;
  name: string;
  category: string;
}

export interface CreateVoucherLineInput {
  accountId: string;
  thirdPartyName: string;
  thirdPartyNit: string;
  costCenter: string;
  description: string;
  debit: number;
  credit: number;
}

export interface CreateVoucherInput {
  voucherType: string;
  periodYm: string;
  costCenter: string;
  thirdPartyId?: string;
  thirdPartyName: string;
  thirdPartyNit: string;
  concept: string;
  lines: CreateVoucherLineInput[];
}

export const EMPTY_FINANCIAL_SUMMARY: FinancialStatementsSummary = {
  totalAssets: 0,
  totalLiabilities: 0,
  totalEquity: 0,
  totalRevenue: 0,
  totalCosts: 0,
  grossProfit: 0,
  totalExpenses: 0,
  netIncome: 0,
  totalDebits: 0,
  totalCredits: 0,
  equityPlusLiabilitiesAndNet: 0,
  equationDifference: 0,
  trialBalanceSquared: true,
  patrimonialEquationBalanced: true,
};

export const EMPTY_EXOGENA_DRAFT: ExogenaPackageDraft = {
  format1001: [],
  format1007: [],
  total1001Pagos: 0,
  total1001Ret: 0,
  total1007Ing: 0,
  alertsCount: 0,
};

export const EMPTY_SNAPSHOT: ContabilidadSnapshot = {
  nextVoucherCode: 'CMP-901',
  nextRetentionCode: 'RET-401',
  defaultUvt: 49799,
  defaultSmmlv: 1423500,
  pucAccounts: [],
  vouchers: [],
  balances: [],
  financialStatements: EMPTY_FINANCIAL_SUMMARY,
  retentions: [],
  workingPapers: [],
  closedPeriods: [],
  exogenaDraft: EMPTY_EXOGENA_DRAFT,
  daneMunicipalities: [],
};

export const PUC_CATEGORY_OPTIONS = [
  { value: 'Activo', label: '1 — Activo' },
  { value: 'Pasivo', label: '2 — Pasivo' },
  { value: 'Patrimonio', label: '3 — Patrimonio' },
  { value: 'Ingreso', label: '4 — Ingreso Operacional' },
  { value: 'Gasto', label: '5 — Gasto Operacional' },
  { value: 'Costo', label: '6 — Costo de Ventas' },
];

export const VOUCHER_TYPE_OPTIONS = [
  { value: 'CD', label: 'CD — Comprobante de Diario' },
  { value: 'CI', label: 'CI — Comprobante de Ingreso' },
  { value: 'CE', label: 'CE — Comprobante de Egreso' },
  { value: 'CC', label: 'CC — Causación Contable / Tributaria' },
  { value: 'NOM', label: 'NOM — Causación de Nómina y Seguridad Social' },
  { value: 'NC', label: 'NC — Nota de Ajuste / Cierre' },
];

export const COST_CENTER_OPTIONS = [
  { value: 'General', label: 'General Corporativo' },
  { value: 'Comercial', label: 'Comercial y Ventas' },
  { value: 'Administración', label: 'Administración y Finanzas' },
  { value: 'Operaciones', label: 'Operaciones y Producción' },
  { value: 'Logística', label: 'Bodega y Logística' },
];

export const RETENTION_CONCEPT_PRESETS = [
  { key: 'HON_PJ', taxKind: 'RETEFUENTE', conceptCode: '5002', conceptName: 'Honorarios y Consultoría Persona Jurídica (11%)', ratePct: 11 },
  { key: 'HON_PN', taxKind: 'RETEFUENTE', conceptCode: '5002', conceptName: 'Honorarios Persona Natural No Declarante (10%)', ratePct: 10 },
  { key: 'SRV_DEC', taxKind: 'RETEFUENTE', conceptCode: '5004', conceptName: 'Servicios Generales Declarante (4%)', ratePct: 4 },
  { key: 'SRV_NODEC', taxKind: 'RETEFUENTE', conceptCode: '5004', conceptName: 'Servicios Generales No Declarante (6%)', ratePct: 6 },
  { key: 'CMP_DEC', taxKind: 'RETEFUENTE', conceptCode: '5007', conceptName: 'Compras Generales Declarante Renta (2.5%)', ratePct: 2.5 },
  { key: 'CMP_NODEC', taxKind: 'RETEFUENTE', conceptCode: '5007', conceptName: 'Compras Generales No Declarante (3.5%)', ratePct: 3.5 },
  { key: 'ARR_INM', taxKind: 'RETEFUENTE', conceptCode: '5005', conceptName: 'Arrendamiento de Bienes Inmuebles (3.5%)', ratePct: 3.5 },
  { key: 'ICA_SRV', taxKind: 'RETEICA', conceptCode: '5004', conceptName: 'ReteICA Servicios y Consultoría (9.66‰ = 0.966%)', ratePct: 0.966 },
  { key: 'ICA_COM', taxKind: 'RETEICA', conceptCode: '5007', conceptName: 'ReteICA Actividad Comercial (11.04‰ = 1.104%)', ratePct: 1.104 },
];
