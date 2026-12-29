import { formatCop } from '@platform/ui-sdk';
import type { AllModulesDataset, FinancialSummary, RemoteIncome } from './models';

export function extractDateKey(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
    const parsed = new Date(clean);
    if (!Number.isNaN(parsed.getTime()) && clean.includes('T')) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
    }
    return clean.slice(0, 10);
  }
  const parsed = new Date(clean);
  if (!Number.isNaN(parsed.getTime())) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
  }
  return '';
}

export function matchesDateRange(rawDate: string | undefined, from: string, to: string): boolean {
  if (!from && !to) return true;
  const key = extractDateKey(rawDate);
  if (!key) return true;
  if (from && key < from) return false;
  if (to && key > to) return false;
  return true;
}

export function formatDateTimeLabel(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean) return '—';
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
  const parsed = new Date(clean);
  if (Number.isNaN(parsed.getTime())) return clean;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${pad(
    parsed.getHours()
  )}:${pad(parsed.getMinutes())}`;
}

export function getCustomerDebt(c: { currentDebt?: number; balance?: number }): number {
  return Math.max(0, Number(c.currentDebt ?? c.balance ?? 0));
}

export function getDefaultSnapshotNotes(typeKey: string): string {
  if (typeKey === 'turno') {
    return 'Cierre ejecutivo consolidado del turno operativo';
  }
  if (typeKey === 'mensual') {
    return 'Balance gerencial consolidado para comité directivo';
  }
  return 'Auditoría interna de cartera CxC e inventario valorizado';
}

export function computeFinancialSummary(
  dataset: AllModulesDataset,
  hasFacturacion: boolean
): FinancialSummary {
  const confirmedInv = dataset.invoices.filter(
    (iv) => (iv.docStatus || 'CONFIRMADA').toUpperCase() !== 'BORRADOR'
  );
  const totalSales = confirmedInv.reduce((s, iv) => s + Number(iv.total || 0), 0);
  const invPaid = confirmedInv.reduce((s, iv) => s + Number(iv.amountPaid || 0), 0);
  const invCxc = confirmedInv.reduce((s, iv) => s + Number(iv.pendingBalance || 0), 0);
  const cliCxc = dataset.customers.reduce((s, c) => s + getCustomerDebt(c), 0);
  const totalPendingReceivables = hasFacturacion ? invCxc : cliCxc;

  const cajaIn = dataset.cashIncomes + dataset.digitalIncomes;
  const totalCollected = Math.max(invPaid, cajaIn);

  let cashCollected = dataset.cashIncomes;
  let digitalCollected = dataset.digitalIncomes;
  if (cashCollected + digitalCollected < invPaid) {
    let posCash = 0;
    let posDig = 0;
    for (const iv of confirmedInv) {
      const paid = Number(iv.amountPaid || 0);
      const pm = (iv.paymentMethod || '').toLowerCase();
      if (
        pm.includes('transfer') ||
        pm.includes('tarjeta') ||
        pm.includes('nequi') ||
        pm.includes('qr') ||
        pm.includes('digital') ||
        pm.includes('datáfono') ||
        pm.includes('datafono')
      ) {
        posDig += paid;
      } else {
        posCash += paid;
      }
    }
    cashCollected = Math.max(cashCollected, posCash);
    digitalCollected = Math.max(digitalCollected, posDig);
  }

  const totalExpenses = dataset.expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  let inventoryCostValue = 0;
  let inventorySaleValue = 0;
  let lowStockCount = 0;
  for (const p of dataset.products) {
    inventoryCostValue += Number(p.costPrice || 0) * Number(p.stock || 0);
    inventorySaleValue += Number(p.salePrice || 0) * Number(p.stock || 0);
    if (Number(p.stock || 0) <= Number(p.minStock || 0)) lowStockCount += 1;
  }

  return {
    confirmedCount: confirmedInv.length,
    totalSales,
    totalCollected,
    cashCollected,
    digitalCollected,
    totalPendingReceivables,
    totalExpenses,
    netOperatingProfit: totalSales - totalExpenses,
    inventoryCostValue,
    inventorySaleValue,
    lowStockCount,
    customersCount: dataset.customers.length,
  };
}

export function mergeCashAndPosIncomes(dataset: AllModulesDataset): RemoteIncome[] {
  const list = [...dataset.incomes];
  const seenIds = new Set(list.map((i) => (i.code || i.id).toUpperCase()));
  for (const inv of dataset.invoices) {
    if ((inv.docStatus || 'CONFIRMADA').toUpperCase() === 'BORRADOR') continue;
    if (Number(inv.amountPaid || 0) <= 0) continue;
    const key = (inv.code || inv.id).toUpperCase();
    if (seenIds.has(key)) continue;
    list.push({
      id: `pos-${inv.id}`,
      code: inv.code || inv.id,
      date: inv.issueDate || inv.date || inv.createdAt,
      concept: `Recaudo Factura ${inv.code || inv.id}`,
      customerName: inv.customerName,
      paymentMethod: inv.paymentMethod || 'Efectivo',
      amount: inv.amountPaid,
    });
  }
  return list;
}

export function buildSectionPrintPayload(opts: {
  reportTitle: string;
  docPrefix: string;
  extraFields: Record<string, string>;
  rows: Array<{ code: string; description: string; qty: number; unitPrice: number; subtotal: number }>;
  grandTotal: number;
  notes?: string;
}): Record<string, unknown> {
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const dateCompact = stamp.slice(0, 10);
  return {
    document_type: opts.reportTitle.toUpperCase(),
    layout_variant: 'carta_membrete',
    document_number: `${opts.docPrefix}-${dateCompact}`,
    issue_date: stamp,
    customer_name: opts.reportTitle,
    payment_method: 'Informe Oficial del Sistema',
    extra_fields: opts.extraFields,
    items: opts.rows.slice(0, 60).map((r) => ({
      code: r.code,
      description: r.description,
      quantity: r.qty,
      unit_price: r.unitPrice,
      subtotal: r.subtotal,
    })),
    subtotal: opts.grandTotal,
    grand_total: opts.grandTotal,
    notes:
      opts.notes ||
      `Reporte generado el ${stamp} con base en los registros activos del módulo (${formatCop(
        opts.grandTotal
      )}).`,
  };
}

export function buildBalancePrintPayload(
  docNum: string,
  issueDate: string,
  kpi: {
    totalSales: number;
    totalCollected: number;
    totalPendingReceivables: number;
    totalExpenses: number;
    netOperatingProfit: number;
    inventoryCostValue: number;
    inventorySaleValue: number;
    lowStockCount: number;
    notes?: string;
  }
): Record<string, unknown> {
  return {
    document_type: 'BALANCE EJECUTIVO CONSOLIDADO',
    layout_variant: 'carta_membrete',
    document_number: docNum,
    issue_date: issueDate,
    customer_name: 'Informe Consolidado de Gerencia',
    payment_method: 'Consolidación Multi-Módulo',
    extra_fields: {
      'Ventas Facturadas': formatCop(kpi.totalSales),
      'Recaudo Ingresado': formatCop(kpi.totalCollected),
      'Cartera por Cobrar': formatCop(kpi.totalPendingReceivables),
      'Egresos Operativos': formatCop(kpi.totalExpenses),
      'Inventario a Costo': formatCop(kpi.inventoryCostValue),
      'Inventario a Venta': formatCop(kpi.inventorySaleValue),
      'Alertas Stock Mínimo': `${kpi.lowStockCount} referencias`,
    },
    items: [
      {
        code: 'ING-VEN',
        description: 'Ingresos Operacionales Consolidados por Ventas',
        quantity: 1,
        unit_price: kpi.totalSales,
        subtotal: kpi.totalSales,
      },
      {
        code: 'EGR-OPE',
        description: 'Menos: Egresos y Gastos Operativos Registrados',
        quantity: 1,
        unit_price: -kpi.totalExpenses,
        subtotal: -kpi.totalExpenses,
      },
    ],
    subtotal: kpi.totalSales,
    discount_total: kpi.totalExpenses,
    grand_total: kpi.netOperatingProfit,
    pending_balance: kpi.totalPendingReceivables,
    notes: kpi.notes || 'Consolidado financiero de los módulos activos de la empresa.',
  };
}
