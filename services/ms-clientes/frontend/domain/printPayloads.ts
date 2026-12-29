import type { Contract, Customer, Receivable } from './models';

export type CurrencyFormatter = (amount: number) => string;

export function buildCustomerPrintPayload(
  c: Customer,
  formatCurrency: CurrencyFormatter
): Record<string, unknown> {
  return {
    document_type: 'FICHA COMERCIAL DE CLIENTE / TERCERO',
    document_number: c.code,
    customer_name: c.name,
    customer_nit: c.nit,
    customer_phone: c.phone,
    customer_address: c.address,
    extra_fields: {
      Código: c.code,
      Convenio: c.contractCode || 'Particular',
      Tarifa: c.tariffName || 'General',
      'Cupo Autorizado': formatCurrency(c.creditLimit),
      Correo: c.email || 'No registrado',
    },
    items: [
      {
        code: c.code,
        description: `Estado actual de cartera del cliente ${c.name}`,
        quantity: 1,
        unit_price: c.currentDebt,
        tax_pct: 0,
        subtotal: c.currentDebt,
      },
    ],
    subtotal: c.currentDebt,
    grand_total: c.currentDebt,
    pending_balance: c.currentDebt,
    notes: `Cupo disponible estimado: ${formatCurrency(Math.max(0, c.creditLimit - c.currentDebt))}`,
  };
}

export function buildReceivablePrintPayload(
  inv: Receivable,
  formatCurrency: CurrencyFormatter
): Record<string, unknown> {
  const abonado = Math.max(0, inv.invoiceTotal - inv.pendingBalance);
  const historySummary =
    (inv.abonos || [])
      .map((a) => `${a.id} (${a.date}): ${formatCurrency(a.amount)} [${a.method}]`)
      .join(' | ') || 'Sin abonos previos registrados.';

  return {
    document_type: 'ESTADO DE CUENTA Y RELACIÓN DE ABONOS',
    document_number: inv.invoiceNumber,
    issue_date: inv.issueDate,
    customer_name: inv.customerName,
    customer_nit: inv.customerNit,
    extra_fields: {
      'Total Facturado': formatCurrency(inv.invoiceTotal),
      'Total Abonado': formatCurrency(abonado),
      'Abonos Aplicados': String((inv.abonos || []).length),
    },
    items: [
      {
        code: inv.invoiceNumber,
        description: `Factura ${inv.invoiceNumber} emitida el ${inv.issueDate}`,
        quantity: 1,
        unit_price: inv.invoiceTotal,
        tax_pct: 0,
        subtotal: inv.invoiceTotal,
      },
    ],
    subtotal: inv.invoiceTotal,
    discount_total: abonado,
    grand_total: inv.pendingBalance,
    pending_balance: inv.pendingBalance,
    notes: historySummary,
  };
}

export function buildContractPrintPayload(
  cnt: Contract,
  formatCurrency: CurrencyFormatter
): Record<string, unknown> {
  return {
    document_type: 'CERTIFICADO DE EJECUCIÓN DE CONVENIO COMERCIAL',
    document_number: cnt.code,
    customer_name: cnt.name,
    customer_nit: cnt.entityNit,
    extra_fields: {
      Código: cnt.code,
      Tarifa: cnt.tariffName || 'General',
      'Tope Presupuestal': formatCurrency(cnt.budgetCeiling),
      'Saldo Disponible': formatCurrency(cnt.availableBalance),
    },
    items: [
      {
        code: cnt.code,
        description: `Consumo acumulado convenio ${cnt.name}`,
        quantity: 1,
        unit_price: cnt.consumedAmount,
        tax_pct: 0,
        subtotal: cnt.consumedAmount,
      },
    ],
    subtotal: cnt.consumedAmount,
    grand_total: cnt.consumedAmount,
    pending_balance: 0,
    notes: `Saldo presupuestal disponible para nuevas órdenes: ${formatCurrency(cnt.availableBalance)}`,
  };
}

export function buildGlobalPortfolioPrintPayload(
  pendingInvoices: readonly Receivable[],
  totalPendingReceivables: number,
  isoDate: string
): Record<string, unknown> {
  return {
    document_type: 'ESTADO CONSOLIDADO DE CUENTAS POR COBRAR (CXC)',
    document_number: `CXC-${isoDate}`,
    customer_name: 'Consolidado General de Cartera',
    items: pendingInvoices.map((inv) => ({
      code: inv.invoiceNumber,
      description: `${inv.customerName} (${inv.customerNit}) — Emisión ${inv.issueDate}`,
      quantity: 1,
      unit_price: inv.pendingBalance,
      tax_pct: 0,
      subtotal: inv.pendingBalance,
    })),
    subtotal: totalPendingReceivables,
    grand_total: totalPendingReceivables,
    pending_balance: totalPendingReceivables,
    notes: 'Relación oficial de obligaciones comerciales pendientes de recaudo.',
  };
}
