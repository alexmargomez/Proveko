import type {
  BankMovement,
  CajaMetrics,
  CajaSummary,
  CashIncome,
  Expense,
  PosFeedData,
} from './models';

export type MoneyFormatter = (amount: number) => string;

export function buildArqueoPrintPayload(
  summary: CajaSummary,
  posFeed: PosFeedData,
  metrics: CajaMetrics,
  formatMoney: MoneyFormatter
): Record<string, unknown> {
  const nowIso = new Date().toISOString();
  return {
    document_type: 'RECIBO_CAJA',
    layout_variant: 'carta_membrete',
    document_number: `ARQ-${nowIso.slice(0, 10)}`,
    issue_date: nowIso.slice(0, 16).replace('T', ' '),
    customer_name: 'Cierre y Arqueo Diario de Caja General',
    payment_method: 'Consolidado Efectivo + Digital',
    extra_fields: {
      'Ventas POS Efectivo': formatMoney(posFeed.posCashSales),
      'Ingresos Manuales Efectivo': formatMoney(summary.cashIncomes),
      'Recaudo Digital Consolidado': formatMoney(metrics.combinedDigitalInflow),
      'Total Gastos Operativos': formatMoney(summary.totalExpenses),
      'Efectivo Neto en Gaveta': formatMoney(metrics.netCashDrawer),
    },
    items: [
      ...(posFeed.posCashSales > 0
        ? [
            {
              code: 'POS-EFE',
              description: 'Recaudo Ventas POS en Efectivo',
              quantity: 1,
              unit_price: posFeed.posCashSales,
              subtotal: posFeed.posCashSales,
            },
          ]
        : []),
      ...(posFeed.posDigitalSales > 0
        ? [
            {
              code: 'POS-DIG',
              description: 'Recaudo Ventas POS Medios Digitales',
              quantity: 1,
              unit_price: posFeed.posDigitalSales,
              subtotal: posFeed.posDigitalSales,
            },
          ]
        : []),
      ...summary.incomes.map((inc) => ({
        code: inc.id,
        description: `INGRESO (${inc.paymentMethod}) — ${inc.category}: ${inc.description}`,
        quantity: 1,
        unit_price: inc.amount,
        subtotal: inc.amount,
      })),
      ...summary.expenses.map((exp) => ({
        code: exp.id,
        description: `EGRESO (${exp.paymentSource}) — ${exp.category}: ${exp.description}`,
        quantity: 1,
        unit_price: -exp.amount,
        subtotal: -exp.amount,
      })),
    ],
    subtotal: metrics.combinedCashInflow + metrics.combinedDigitalInflow,
    grand_total: metrics.netCashDrawer,
    notes: 'Arqueo físico de caja verificado por cajero responsable y administración.',
  };
}

export function buildIncomeReceiptPayload(inc: CashIncome): Record<string, unknown> {
  return {
    document_type: 'RECIBO DE CAJA — INGRESO',
    layout_variant: 'carta_membrete',
    document_number: inc.id,
    issue_date: inc.date,
    customer_name: inc.responsible || 'Caja Principal',
    payment_method: inc.paymentMethod,
    extra_fields: {
      Categoría: inc.category,
      'Medio de Pago': inc.paymentMethod,
      Responsable: inc.responsible,
    },
    items: [
      {
        code: inc.id,
        description: inc.description,
        quantity: 1,
        unit_price: inc.amount,
        subtotal: inc.amount,
      },
    ],
    subtotal: inc.amount,
    grand_total: inc.amount,
    notes: 'Comprobante oficial de apertura o ingreso operativo en bóveda de caja.',
  };
}

export function buildExpenseReceiptPayload(exp: Expense): Record<string, unknown> {
  return {
    document_type: 'COMPROBANTE DE EGRESO',
    layout_variant: 'carta_membrete',
    document_number: exp.id,
    issue_date: exp.date,
    customer_name: exp.responsible || 'Caja Principal',
    payment_method: exp.paymentSource,
    extra_fields: {
      Categoría: exp.category,
      'Fuente de Pago': exp.paymentSource,
      Responsable: exp.responsible,
    },
    items: [
      {
        code: exp.id,
        description: exp.description,
        quantity: 1,
        unit_price: exp.amount,
        subtotal: exp.amount,
      },
    ],
    subtotal: exp.amount,
    grand_total: exp.amount,
    notes: 'Comprobante oficial de salida operativa de caja. Firma de recibido conforme.',
  };
}

export function buildBankReceiptPayload(m: BankMovement): Record<string, unknown> {
  return {
    document_type: 'SOPORTE BANCARIO',
    layout_variant: 'carta_membrete',
    document_number: m.id,
    issue_date: m.date,
    customer_name: m.accountName,
    payment_method: m.movementType,
    extra_fields: {
      Cuenta: m.accountName,
      Referencia: m.reference || 'N/A',
    },
    items: [
      {
        code: m.id,
        description: m.concept,
        quantity: 1,
        unit_price: m.amount,
        subtotal: m.amount,
      },
    ],
    grand_total: m.amount,
  };
}

export function buildBankExtractPrintPayload(
  bankMovements: readonly BankMovement[],
  metrics: CajaMetrics,
  bankInTotal: number,
  bankOutTotal: number,
  formatMoney: MoneyFormatter
): Record<string, unknown> {
  const nowIso = new Date().toISOString();
  return {
    document_type: 'EXTRACTO DE TESORERÍA',
    layout_variant: 'carta_membrete',
    document_number: `CONC-${nowIso.slice(0, 10)}`,
    issue_date: nowIso.slice(0, 16).replace('T', ' '),
    customer_name: 'Conciliación Tesorería Bancos y Billeteras Digitales',
    extra_fields: {
      'Recaudo Digital': formatMoney(metrics.combinedDigitalInflow),
      'Entradas Conciliadas': formatMoney(bankInTotal),
      'Salidas Conciliadas': formatMoney(bankOutTotal),
    },
    items: bankMovements.map((m) => {
      const signed = m.movementType === 'Ingreso' ? m.amount : -m.amount;
      return {
        code: m.id,
        description: `${m.accountName} [${m.movementType}] — ${m.concept} (Ref: ${m.reference || 'S/R'})`,
        quantity: 1,
        unit_price: signed,
        subtotal: signed,
      };
    }),
    grand_total: metrics.reconciledDigitalBalance,
    notes: 'Extracto interno de movimientos conciliados en cuentas bancarias y billeteras digitales.',
  };
}
