import type {
  ClientesModuleKey,
  ClientesSnapshot,
  Contract,
  Customer,
  Receivable,
} from './models';
import { VALID_MODULES } from './models';

export interface CustomerPillCounts {
  readonly clean: number;
  readonly debt: number;
  readonly withContract: number;
}

export interface ClientesPortfolioSummary {
  readonly totalCustomersDebt: number;
  readonly totalCreditLimit: number;
  readonly availableGlobalCredit: number;
  readonly totalPendingReceivables: number;
  readonly totalAbonosActive: number;
  readonly totalBudgetCeiling: number;
  readonly totalConsumedContractBudget: number;
  readonly totalAvailableContractBalance: number;
  readonly customersWithCreditCount: number;
  readonly receivablesNoAbonosCount: number;
  readonly receivablesPartialCount: number;
  readonly contractsAvailableCount: number;
  readonly contractsHighExecCount: number;
}

export interface CsvExportData {
  readonly filename: string;
  readonly headers: string[];
  readonly rows: (readonly (string | number)[])[];
}

export function resolveEffectiveModule(
  activeModuleKey: string,
  hasModule: (moduleKey: string) => boolean
): ClientesModuleKey {
  if (VALID_MODULES.includes(activeModuleKey as ClientesModuleKey) && hasModule(activeModuleKey)) {
    return activeModuleKey as ClientesModuleKey;
  }
  return VALID_MODULES.find((m) => hasModule(m)) || 'directorio_clientes';
}

export function computeCustomerPillCounts(customers: readonly Customer[]): CustomerPillCounts {
  let clean = 0;
  let debt = 0;
  let withContract = 0;
  for (const c of customers) {
    if (c.currentDebt > 0) debt += 1;
    else clean += 1;
    if (c.contractId) withContract += 1;
  }
  return { clean, debt, withContract };
}

export function filterCustomers(
  customers: readonly Customer[],
  pill: string,
  searchQuery: string
): Customer[] {
  const q = searchQuery.trim().toLowerCase();
  return customers.filter((c) => {
    if (pill === 'CLEAN' && c.currentDebt > 0) return false;
    if (pill === 'DEBT' && c.currentDebt <= 0) return false;
    if (pill === 'CONTRACT' && !c.contractId) return false;
    if (!q) return true;
    return (
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.nit.toLowerCase().includes(q) ||
      (c.address || '').toLowerCase().includes(q) ||
      c.contractCode.toLowerCase().includes(q)
    );
  });
}

export function filterReceivables(
  pendingInvoices: readonly Receivable[],
  pill: string,
  searchQuery: string
): Receivable[] {
  const q = searchQuery.trim().toLowerCase();
  return pendingInvoices.filter((inv) => {
    const hasAbonos = (inv.abonos || []).length > 0;
    if (pill === 'NO_ABONOS' && hasAbonos) return false;
    if (pill === 'PARTIAL' && !hasAbonos) return false;
    if (!q) return true;
    return (
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q) ||
      inv.customerNit.toLowerCase().includes(q)
    );
  });
}

export function filterContracts(
  contracts: readonly Contract[],
  pill: string,
  searchQuery: string
): Contract[] {
  const q = searchQuery.trim().toLowerCase();
  return contracts.filter((c) => {
    const ratio = c.budgetCeiling > 0 ? c.consumedAmount / c.budgetCeiling : 0;
    if (pill === 'HIGH_EXEC' && ratio < 0.5) return false;
    if (pill === 'AVAILABLE' && c.availableBalance <= 0) return false;
    if (!q) return true;
    return (
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      (c.entityNit || '').toLowerCase().includes(q) ||
      (c.tariffName || '').toLowerCase().includes(q)
    );
  });
}

export function computePortfolioSummary(snapshot: ClientesSnapshot): ClientesPortfolioSummary {
  const totalCustomersDebt = snapshot.customers.reduce((acc, c) => acc + c.currentDebt, 0);
  const totalCreditLimit = snapshot.customers.reduce((acc, c) => acc + c.creditLimit, 0);
  const availableGlobalCredit = Math.max(0, totalCreditLimit - totalCustomersDebt);
  const totalPendingReceivables = snapshot.pendingInvoices.reduce((acc, inv) => acc + inv.pendingBalance, 0);
  const totalAbonosActive = snapshot.pendingInvoices.reduce(
    (acc, inv) => acc + Math.max(0, inv.invoiceTotal - inv.pendingBalance),
    0
  );
  const totalBudgetCeiling = snapshot.contracts.reduce((acc, c) => acc + c.budgetCeiling, 0);
  const totalConsumedContractBudget = snapshot.contracts.reduce((acc, c) => acc + c.consumedAmount, 0);
  const totalAvailableContractBalance = snapshot.contracts.reduce((acc, c) => acc + c.availableBalance, 0);
  const customersWithCreditCount = snapshot.customers.filter((c) => c.creditLimit > 0).length;
  const receivablesNoAbonosCount = snapshot.pendingInvoices.filter((i) => (i.abonos || []).length === 0).length;
  const receivablesPartialCount = snapshot.pendingInvoices.filter((i) => (i.abonos || []).length > 0).length;
  const contractsAvailableCount = snapshot.contracts.filter((c) => c.availableBalance > 0).length;
  const contractsHighExecCount = snapshot.contracts.filter(
    (c) => c.budgetCeiling > 0 && c.consumedAmount / c.budgetCeiling >= 0.5
  ).length;

  return {
    totalCustomersDebt,
    totalCreditLimit,
    availableGlobalCredit,
    totalPendingReceivables,
    totalAbonosActive,
    totalBudgetCeiling,
    totalConsumedContractBudget,
    totalAvailableContractBalance,
    customersWithCreditCount,
    receivablesNoAbonosCount,
    receivablesPartialCount,
    contractsAvailableCount,
    contractsHighExecCount,
  };
}

export function computeCustomerCreditUsage(customer: Customer): {
  readonly hasDebt: boolean;
  readonly usagePct: number;
  readonly barTone: 'emerald' | 'amber' | 'rose';
} {
  const hasDebt = customer.currentDebt > 0;
  const usagePct =
    customer.creditLimit > 0
      ? (customer.currentDebt / customer.creditLimit) * 100
      : hasDebt
      ? 100
      : 0;
  const barTone: 'emerald' | 'amber' | 'rose' =
    usagePct >= 85 ? 'rose' : usagePct >= 45 || hasDebt ? 'amber' : 'emerald';
  return { hasDebt, usagePct, barTone };
}

export function computeReceivableProgress(inv: Receivable): {
  readonly paid: number;
  readonly paidPct: number;
  readonly abonosCount: number;
} {
  const paid = Math.max(0, inv.invoiceTotal - inv.pendingBalance);
  const paidPct = inv.invoiceTotal > 0 ? (paid / inv.invoiceTotal) * 100 : 0;
  return { paid, paidPct, abonosCount: (inv.abonos || []).length };
}

export function computeContractExecution(cnt: Contract): {
  readonly execPct: number;
  readonly barTone: 'emerald' | 'amber' | 'rose';
} {
  const execPct = cnt.budgetCeiling > 0 ? (cnt.consumedAmount / cnt.budgetCeiling) * 100 : 0;
  const barTone: 'emerald' | 'amber' | 'rose' =
    execPct >= 85 ? 'rose' : execPct >= 55 ? 'amber' : 'emerald';
  return { execPct, barTone };
}

export function composeCustomerAddress(address: string, city: string): string {
  return [address.trim(), city.trim()].filter(Boolean).join(' · ');
}

export function findCustomerPendingReceivable(
  pendingInvoices: readonly Receivable[],
  customer: Customer
): Receivable | undefined {
  return pendingInvoices.find(
    (inv) => inv.customerId === customer.id || (Boolean(inv.customerNit) && inv.customerNit === customer.nit)
  );
}

export function buildCustomersCsvData(customers: readonly Customer[]): CsvExportData {
  return {
    filename: 'directorio_clientes.csv',
    headers: [
      'Código',
      'Razón Social / Nombre',
      'NIT / Documento',
      'Teléfono',
      'Correo',
      'Dirección',
      'Convenio',
      'Tarifa',
      'Cupo Crédito',
      'Saldo Cartera',
    ],
    rows: customers.map((c) => [
      c.code,
      c.name,
      c.nit,
      c.phone,
      c.email,
      c.address,
      c.contractCode || 'Particular',
      c.tariffName || 'Plena',
      c.creditLimit,
      c.currentDebt,
    ]),
  };
}

export function buildReceivablesCsvData(pendingInvoices: readonly Receivable[]): CsvExportData {
  return {
    filename: 'cartera_cuentas_por_cobrar.csv',
    headers: [
      'Factura',
      'Fecha Emisión',
      'Cliente',
      'NIT',
      'Total Factura',
      'Total Abonado',
      'Saldo Pendiente',
      'Cantidad Abonos',
    ],
    rows: pendingInvoices.map((inv) => [
      inv.invoiceNumber,
      inv.issueDate,
      inv.customerName,
      inv.customerNit,
      inv.invoiceTotal,
      Math.max(0, inv.invoiceTotal - inv.pendingBalance),
      inv.pendingBalance,
      (inv.abonos || []).length,
    ]),
  };
}

export function buildContractsCsvData(contracts: readonly Contract[]): CsvExportData {
  return {
    filename: 'convenios_comerciales.csv',
    headers: ['Código', 'Convenio', 'NIT Entidad', 'Tarifa', 'Tope Presupuestal', 'Consumido', 'Saldo Disponible'],
    rows: contracts.map((c) => [
      c.code,
      c.name,
      c.entityNit,
      c.tariffName || 'General',
      c.budgetCeiling,
      c.consumedAmount,
      c.availableBalance,
    ]),
  };
}
