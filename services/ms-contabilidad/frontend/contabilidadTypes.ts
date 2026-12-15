import { formatCop } from '@platform/ui-sdk';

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

export interface TaxRetention {
  id: string;
  code: string;
  taxKind: string;
  conceptCode: string;
  conceptName: string;
  thirdPartyName: string;
  thirdPartyNit: string;
  nitDv: string;
  daneCode: string;
  municipality: string;
  periodYm: string;
  baseAmount: number;
  ratePct: number;
  retainedAmount: number;
  voucherCode: string;
  createdBy: string;
  createdAt: string;
}

export interface WorkingPaper {
  id: string;
  code: string;
  paperType: string;
  title: string;
  periodYm: string;
  thirdPartyNit: string;
  summaryValue: number;
  verdict: string;
  payload: Record<string, unknown>;
  createdBy: string;
  createdAt: string;
}

export interface ExogenaRow {
  format: string;
  conceptCode: string;
  conceptName: string;
  docType: string;
  thirdPartyNit: string;
  nitDv: string;
  thirdPartyName: string;
  daneCode: string;
  municipality: string;
  grossAmount: number;
  retainedFuente: number;
  retainedIca: number;
  retainedIva: number;
  nitValid: boolean;
  auditAlert: string;
}

export interface ExogenaPackageDraft {
  format1001: ExogenaRow[];
  format1007: ExogenaRow[];
  total1001Pagos: number;
  total1001Ret: number;
  total1007Ing: number;
  alertsCount: number;
}

export interface DaneMunicipality {
  code: string;
  name: string;
  department: string;
}

export interface ContabilidadAllResponse {
  ok: boolean;
  nextCode: string;
  nextVoucherCode: string;
  nextRetentionCode?: string;
  nextPaperCode?: string;
  defaultUvt?: number;
  defaultSmmlv?: number;
  pucAccounts: PucAccount[];
  vouchers: AccountingVoucher[];
  balances: AccountBalance[];
  financialStatements?: FinancialStatementsSummary;
  retentions?: TaxRetention[];
  workingPapers?: WorkingPaper[];
  closedPeriods?: ClosedPeriod[];
  exogenaDraft?: ExogenaPackageDraft;
  daneMunicipalities?: DaneMunicipality[];
}

export interface RemoteCustomer {
  id: string;
  name: string;
  nit: string;
}

export interface RemoteEmployee {
  id: string;
  name: string;
  docNumber: string;
  baseSalary: number;
  active: boolean;
}

export interface UgppEmployeeRowInput {
  rowId: string;
  employeeName: string;
  docNumber: string;
  baseSalary: string;
  salaryExtras: string;
  nonSalaryPay: string;
}

export interface UgppAuditResult {
  periodYm: string;
  smmlv: number;
  workingHoursMonth: number;
  employeesCount: number;
  excessAlertsCount: number;
  totalSalary: number;
  totalNonSalary: number;
  totalExcessIbc: number;
  totalAdjustedIbc: number;
  totalEmployerContrib: number;
  rows: Array<{
    employeeName: string;
    docNumber: string;
    salaryTotal: number;
    nonSalaryPay: number;
    totalRemuneration: number;
    nonSalaryPct: number;
    cap40Amount: number;
    excessOver40: number;
    adjustedIbc: number;
    exoneratedArt114: boolean;
    employerContribEst: number;
    hourlyValueLaw2101: number;
    status: string;
  }>;
  suggestedVoucher: Array<{
    accountId: string;
    description: string;
    debit: number;
    credit: number;
  }>;
}

export interface RstSimulationResult {
  activityGroup: string;
  uvtValue: number;
  grossIncomeUvt: number;
  eligibleForRst: boolean;
  ineligibilityReason: string;
  ordinaryTaxableProfit: number;
  ordinaryIncomeTax35: number;
  ordinaryIcaTax: number;
  ordinaryTotalTax: number;
  ordinaryEffectivePct: number;
  rstAppliedRatePct: number;
  rstGrossTax: number;
  rstPensionDiscount: number;
  rstNetTax: number;
  rstEffectivePct: number;
  annualSavingsWithRst: number;
  recommendedRegime: string;
  recommendationExplanation: string;
}

export interface SanctionCalcResult {
  sanctionType: string;
  normativeBasis: string;
  uvtValue: number;
  minimumSanction10Uvt: number;
  baseCalculated: number;
  art640FactorApplied: number;
  afterArt640: number;
  minimumFloorApplied: boolean;
  finalPayable490: number;
}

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
  {
    key: 'HON_PJ',
    taxKind: 'RETEFUENTE',
    conceptCode: '5002',
    conceptName: 'Honorarios y Consultoría Persona Jurídica (11%)',
    ratePct: 11,
  },
  {
    key: 'HON_PN',
    taxKind: 'RETEFUENTE',
    conceptCode: '5002',
    conceptName: 'Honorarios Persona Natural No Declarante (10%)',
    ratePct: 10,
  },
  {
    key: 'SRV_DEC',
    taxKind: 'RETEFUENTE',
    conceptCode: '5004',
    conceptName: 'Servicios Generales Declarante (4%)',
    ratePct: 4,
  },
  {
    key: 'SRV_NODEC',
    taxKind: 'RETEFUENTE',
    conceptCode: '5004',
    conceptName: 'Servicios Generales No Declarante (6%)',
    ratePct: 6,
  },
  {
    key: 'CMP_DEC',
    taxKind: 'RETEFUENTE',
    conceptCode: '5007',
    conceptName: 'Compras Generales Declarante Renta (2.5%)',
    ratePct: 2.5,
  },
  {
    key: 'CMP_NODEC',
    taxKind: 'RETEFUENTE',
    conceptCode: '5007',
    conceptName: 'Compras Generales No Declarante (3.5%)',
    ratePct: 3.5,
  },
  {
    key: 'ARR_INM',
    taxKind: 'RETEFUENTE',
    conceptCode: '5005',
    conceptName: 'Arrendamiento de Bienes Inmuebles (3.5%)',
    ratePct: 3.5,
  },
  {
    key: 'ICA_SRV',
    taxKind: 'RETEICA',
    conceptCode: '5004',
    conceptName: 'ReteICA Servicios y Consultoría (9.66‰ = 0.966%)',
    ratePct: 0.966,
  },
  {
    key: 'ICA_COM',
    taxKind: 'RETEICA',
    conceptCode: '5007',
    conceptName: 'ReteICA Actividad Comercial (11.04‰ = 1.104%)',
    ratePct: 1.104,
  },
];

const DIAN_WEIGHTS = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];

export function computeClientNitDv(raw: string): {
  digits: string;
  dv: string;
  formatted: string;
} {
  const cleanPart = (raw || '').split('-')[0].replace(/\D/g, '');
  if (cleanPart.length < 5 || cleanPart.length > 15) {
    return { digits: cleanPart, dv: '', formatted: cleanPart };
  }
  if (cleanPart.startsWith('222222222')) {
    return { digits: '222222222', dv: '', formatted: '222222222' };
  }
  let sum = 0;
  for (let i = 0; i < cleanPart.length; i++) {
    const d = Number(cleanPart[cleanPart.length - 1 - i]);
    sum += d * DIAN_WEIGHTS[i];
  }
  const rem = sum % 11;
  const dv = String(rem > 1 ? 11 - rem : rem);
  return { digits: cleanPart, dv, formatted: `${cleanPart}-${dv}` };
}

export function effectiveVoucherLines(v: AccountingVoucher): VoucherLine[] {
  if (v.lines && v.lines.length >= 2) {
    return v.lines;
  }
  return [
    {
      lineNumber: 1,
      accountId: v.debitAccountId,
      accountCode: v.debitAccountCode,
      accountName: v.debitAccountName,
      thirdPartyName: v.thirdPartyName,
      thirdPartyNit: v.thirdPartyNit,
      costCenter: v.costCenter || 'General',
      description: v.concept,
      debit: v.amount,
      credit: 0,
    },
    {
      lineNumber: 2,
      accountId: v.creditAccountId,
      accountCode: v.creditAccountCode,
      accountName: v.creditAccountName,
      thirdPartyName: v.thirdPartyName,
      thirdPartyNit: v.thirdPartyNit,
      costCenter: v.costCenter || 'General',
      description: v.concept,
      debit: 0,
      credit: v.amount,
    },
  ];
}

export function buildVoucherPrintPayload(v: AccountingVoucher): Record<string, unknown> {
  const lines = effectiveVoucherLines(v);
  return {
    document_type: `COMPROBANTE CONTABLE (${v.voucherType || 'CD'})`,
    layout_variant: 'carta_membrete',
    document_number: v.code,
    issue_date: v.createdAt,
    customer_name: v.thirdPartyName || 'Tercero General',
    customer_nit: v.thirdPartyNit || '222222222',
    payment_method: `Partida Doble · ${lines.length} líneas PUC`,
    extra_fields: {
      'Tipo Comprobante': v.voucherType || 'CD',
      'Periodo Contable': v.periodYm || (v.createdAt || '').slice(0, 7),
      'Centro de Costo': v.costCenter || 'General',
      Concepto: v.concept,
      'Suma Débitos': formatCop(v.amount),
      'Suma Créditos': formatCop(v.amount),
    },
    items: lines.map((ln) => ({
      code: ln.accountCode,
      description: `${ln.accountName} — ${ln.description} [${ln.debit > 0 ? 'DÉBITO' : 'CRÉDITO'}]`,
      quantity: 1,
      unit_price: ln.debit > 0 ? ln.debit : ln.credit,
      subtotal: ln.debit > 0 ? ln.debit : ln.credit,
    })),
    subtotal: v.amount,
    grand_total: v.amount,
    notes: `Asiento contable cuadrado en partida doble (${formatCop(v.amount)} DB = ${formatCop(
      v.amount
    )} CR).`,
  };
}
