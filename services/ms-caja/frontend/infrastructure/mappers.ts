import type {
  BankMovement,
  CajaSummary,
  CashIncome,
  Expense,
  PosFeedData,
} from '../domain/models';

export interface CajaSummaryDto {
  readonly ok?: boolean;
  readonly cashIncomes?: number;
  readonly digitalIncomes?: number;
  readonly cashSales?: number;
  readonly digitalSales?: number;
  readonly totalExpenses?: number;
  readonly cashExpenses?: number;
  readonly netCash?: number;
  readonly bankInTotal?: number;
  readonly bankOutTotal?: number;
  readonly nextIncomeCode?: string;
  readonly nextExpenseCode?: string;
  readonly nextBankCode?: string;
  readonly incomes?: CashIncome[];
  readonly expenses?: Expense[];
  readonly bankMovements?: BankMovement[];
}

export interface PosInvoiceSummaryDto {
  readonly id: string;
  readonly date?: string;
  readonly issueDate?: string;
  readonly customerName?: string;
  readonly paymentMethod?: string;
  readonly amountPaid?: number;
  readonly total?: number;
  readonly docStatus?: string;
}

export interface FacturacionSummaryDto {
  readonly ok?: boolean;
  readonly cashSales?: number;
  readonly digitalSales?: number;
  readonly cashCollected?: number;
  readonly digitalCollected?: number;
}

export interface PosFeedDto {
  readonly ok?: boolean;
  readonly invoices?: PosInvoiceSummaryDto[];
  readonly notes?: unknown[];
  readonly facturacionSummary?: FacturacionSummaryDto;
}

export function mapCajaSummaryDto(dto: CajaSummaryDto): CajaSummary {
  return {
    cashIncomes: dto.cashIncomes || 0,
    digitalIncomes: dto.digitalIncomes || 0,
    cashSales: dto.cashSales || 0,
    digitalSales: dto.digitalSales || 0,
    totalExpenses: dto.totalExpenses || 0,
    cashExpenses: dto.cashExpenses || 0,
    netCash: dto.netCash || 0,
    bankInTotal: dto.bankInTotal || 0,
    bankOutTotal: dto.bankOutTotal || 0,
    nextIncomeCode: dto.nextIncomeCode || 'ING-303',
    nextExpenseCode: dto.nextExpenseCode || 'EGR-508',
    nextBankCode: dto.nextBankCode || 'BCO-208',
    incomes: (dto.incomes || []).map((inc) => ({ ...inc, source: 'CAJA' })),
    expenses: dto.expenses || [],
    bankMovements: (dto.bankMovements || []).map((m) => ({ ...m, source: 'BANCO' })),
  };
}

export function mapPosFeedDto(dto: PosFeedDto): PosFeedData {
  const todayStr = new Date().toISOString().slice(0, 10);
  const invoices = Array.isArray(dto.invoices) ? dto.invoices : [];
  const mappedPosIncomes: CashIncome[] = [];
  let calcCash = 0;
  let calcDigital = 0;

  for (const inv of invoices) {
    const docStatus = (inv.docStatus || 'CONFIRMADA').toUpperCase();
    const paid = Number(inv.amountPaid ?? 0) || 0;
    if (docStatus === 'BORRADOR' || docStatus === 'ANULADA_NC' || paid <= 0) {
      continue;
    }
    const method = (inv.paymentMethod || 'Efectivo').trim() || 'Efectivo';
    const isCash = method.toLowerCase().includes('efectivo');
    if (isCash) {
      calcCash += paid;
    } else {
      calcDigital += paid;
    }
    mappedPosIncomes.push({
      id: inv.id,
      date: inv.issueDate || inv.date || todayStr,
      category: 'Recaudo Factura POS',
      description: inv.customerName
        ? `Venta a ${inv.customerName}`
        : 'Venta confirmada en Facturación POS',
      amount: paid,
      paymentMethod: method,
      responsible: 'Facturación POS',
      source: 'POS',
      isDigitalPos: !isCash,
    });
  }

  const summary = dto.facturacionSummary;
  const summaryCashRaw = summary?.cashSales ?? summary?.cashCollected;
  const summaryDigitalRaw = summary?.digitalSales ?? summary?.digitalCollected;

  if (mappedPosIncomes.length > 0) {
    return {
      posCashSales: summaryCashRaw !== undefined ? Number(summaryCashRaw || 0) : calcCash,
      posDigitalSales: summaryDigitalRaw !== undefined ? Number(summaryDigitalRaw || 0) : calcDigital,
      posIncomes: mappedPosIncomes,
    };
  }

  // Fallback to aggregated POS totals when individual invoices are not present.
  const cSales = Number(summaryCashRaw ?? 0) || 0;
  const dSales = Number(summaryDigitalRaw ?? 0) || 0;
  const fallbackRows: CashIncome[] = [];

  if (cSales > 0) {
    fallbackRows.push({
      id: 'POS-EFE',
      date: todayStr,
      category: 'Recaudo Facturación POS',
      description: 'Recaudo acumulado de ventas POS en efectivo',
      amount: cSales,
      paymentMethod: 'Efectivo',
      responsible: 'Facturación POS',
      source: 'POS',
      isDigitalPos: false,
    });
  }
  if (dSales > 0) {
    fallbackRows.push({
      id: 'POS-DIG',
      date: todayStr,
      category: 'Recaudo Facturación POS',
      description: 'Recaudo acumulado de ventas POS en medios digitales',
      amount: dSales,
      paymentMethod: 'Medios Digitales',
      responsible: 'Facturación POS',
      source: 'POS',
      isDigitalPos: true,
    });
  }

  return {
    posCashSales: cSales,
    posDigitalSales: dSales,
    posIncomes: fallbackRows,
  };
}
