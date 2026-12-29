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

export interface ContabilidadLookups {
  customers: RemoteCustomer[];
  employees: RemoteEmployee[];
}

export interface NitApiValidation {
  rawInput: string;
  baseNit: string;
  computedDv: string;
  providedDv: string;
  formattedNit: string;
  valid: boolean;
  isGenericConsumer: boolean;
  message: string;
}

export interface BatchNitValidationRow {
  raw: string;
  baseNit: string;
  dv: string;
  formatted: string;
  providedDv: string;
  valid: boolean;
}

export interface TaxDraftSummary {
  ivaGenerado: number;
  ivaDescontable: number;
  ivaSaldoPagar: number;
  ivaSaldoFavor: number;
  retefuenteHonorarios: number;
  retefuenteServicios: number;
  retefuenteArrendamientos: number;
  retefuenteCompras: number;
  retefuenteTotalPuc: number;
  reteicaPuc: number;
  anticipoRetefuenteFavor: number;
  rentaEstimadaPuc: number;
}

export interface ThirdPartyCertificate {
  nitKey: string;
  formattedNit: string;
  thirdPartyName: string;
  municipality: string;
  totalBase: number;
  totalRetefuente: number;
  totalReteica: number;
  totalRetained: number;
  items: TaxRetention[];
}

export interface UgppEmployeeRowInput {
  rowId: string;
  employeeName: string;
  docNumber: string;
  baseSalary: string;
  salaryExtras: string;
  nonSalaryPay: string;
}

export interface UgppAuditRow {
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
}

export interface UgppSuggestedLine {
  accountId: string;
  description: string;
  debit: number;
  credit: number;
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
  rows: UgppAuditRow[];
  suggestedVoucher: UgppSuggestedLine[];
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

export interface CreateRetentionInput {
  taxKind: string;
  conceptCode: string;
  conceptName: string;
  thirdPartyName: string;
  thirdPartyNit: string;
  daneCode: string;
  periodYm: string;
  baseAmount: number;
  ratePct: number;
  autoPostPuc: boolean;
}

export interface UgppAuditInput {
  periodYm: string;
  smmlv: number;
  applyArt114Exon: boolean;
  workingHoursLaw: number;
  employees: Array<{
    employeeName: string;
    docNumber: string;
    baseSalary: number;
    salaryExtras: number;
    nonSalaryPay: number;
  }>;
}

export interface RstSimulationInput {
  activityGroup: string;
  annualGrossIncome: number;
  annualCostsAndExpenses: number;
  annualEmployerPension: number;
  icaRatePerMil: number;
  uvtValue: number;
}

export interface SanctionCalcInput {
  sanctionType: string;
  taxAmountDue: number;
  grossIncomeFallback: number;
  monthsLate: number;
  art640Factor: number;
  uvtValue: number;
}

export interface SaveWorkingPaperInput {
  paperType: string;
  title: string;
  periodYm: string;
  thirdPartyNit: string;
  summaryValue: number;
  verdict: string;
  payload: Record<string, unknown>;
}
