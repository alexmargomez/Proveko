import { formatCop } from '@platform/ui-sdk';
import {
  VALID_REPORT_MODULES,
  type AllModulesDataset,
  type FinancialSummary,
  type ReportModuleKey,
  type ReportSectionMeta,
} from './models';

export function resolveCurrentReportModule(
  activeModuleKey: string,
  hasModule: (moduleKey: string) => boolean
): ReportModuleKey {
  if (
    (VALID_REPORT_MODULES as readonly string[]).includes(activeModuleKey) &&
    hasModule(activeModuleKey)
  ) {
    return activeModuleKey as ReportModuleKey;
  }
  return VALID_REPORT_MODULES.find((m) => hasModule(m)) || 'centro_reportes';
}

export function buildEnabledReportSections(
  dataset: AllModulesDataset,
  financialSummary: FinancialSummary,
  hasService: (serviceKey: string) => boolean
): ReportSectionMeta[] {
  const all: ReportSectionMeta[] = [
    {
      key: 'ventas',
      serviceKey: 'ms-facturacion',
      category: 'Comercial y Finanzas',
      title: 'Reporte de Ventas y Facturación',
      shortTitle: 'Ventas y Facturación',
      description:
        'Facturas emitidas, estados DIAN, medios de pago, notas crédito/débito y cotizaciones.',
      accentBg: '#eff6ff',
      accentFg: '#1d4ed8',
      metricBadge: `${financialSummary.confirmedCount} fact. · ${formatCop(
        financialSummary.totalSales
      )}`,
      secondaryNote: `${dataset.quotes.length} cotización(es) · ${dataset.adjustmentNotes.length} nota(s)`,
    },
    {
      key: 'inventario',
      serviceKey: 'ms-inventario',
      category: 'Inventario y Abastecimiento',
      title: 'Reporte de Inventario y Kardex',
      shortTitle: 'Inventario y Kardex',
      description:
        'Existencias valorizadas a costo y venta, margen bruto potencial, alertas de stock y Kardex.',
      accentBg: '#ecfdf5',
      accentFg: '#047857',
      metricBadge: `${dataset.products.length} SKU · ${formatCop(
        financialSummary.inventoryCostValue
      )}`,
      secondaryNote:
        financialSummary.lowStockCount > 0
          ? `${financialSummary.lowStockCount} alerta(s) bajo stock mínimo`
          : 'Niveles de stock óptimos',
    },
    {
      key: 'clientes',
      serviceKey: 'ms-clientes',
      category: 'Comercial y Finanzas',
      title: 'Reporte de Clientes y Cartera CxC',
      shortTitle: 'Clientes y Cartera CxC',
      description:
        'Directorio de clientes, saldos pendientes por cobrar, cupos de crédito y convenios.',
      accentBg: '#fffbeb',
      accentFg: '#b45309',
      metricBadge: `${dataset.customers.length} clientes · CxC ${formatCop(
        financialSummary.totalPendingReceivables
      )}`,
      secondaryNote: `${dataset.pendingInvoices.length} factura(s) con saldo · ${dataset.contracts.length} convenio(s)`,
    },
    {
      key: 'caja',
      serviceKey: 'ms-caja',
      category: 'Comercial y Finanzas',
      title: 'Reporte de Caja, Ingresos y Gastos',
      shortTitle: 'Caja, Ingresos y Gastos',
      description:
        'Arqueo de ingresos en efectivo y digital, comprobantes de gasto y movimientos bancarios.',
      accentBg: '#f0fdf4',
      accentFg: '#15803d',
      metricBadge: `Ingresos ${formatCop(financialSummary.totalCollected)}`,
      secondaryNote: `Gastos ${formatCop(financialSummary.totalExpenses)} · ${dataset.expenses.length} egreso(s)`,
    },
    {
      key: 'compras',
      serviceKey: 'ms-compras',
      category: 'Inventario y Abastecimiento',
      title: 'Reporte de Compras y Proveedores',
      shortTitle: 'Compras y Proveedores',
      description:
        'Órdenes de compra ingresadas a bodega, inversión acumulada y proveedores homologados.',
      accentBg: '#f5f3ff',
      accentFg: '#6d28d9',
      metricBadge: `${dataset.purchaseOrders.length} OC · ${formatCop(
        dataset.purchaseOrders.reduce((s, o) => s + Number(o.totalCost || 0), 0)
      )}`,
      secondaryNote: `${dataset.suppliers.length} proveedor(es) registrado(s)`,
    },
    {
      key: 'comandas',
      serviceKey: 'ms-comandas',
      category: 'Operación Especializada',
      title: 'Reporte de Restaurante y Comandas',
      shortTitle: 'Restaurante y Comandas',
      description:
        'Comandas liquidadas en el tiempo, ventas por canal (Mesa, Domicilio, Llevar) y meseros.',
      accentBg: '#fff7ed',
      accentFg: '#c2410c',
      metricBadge: `${dataset.orderHistory.length} facturadas · ${formatCop(
        dataset.orderHistory.reduce((s, h) => s + Number(h.total || 0), 0)
      )}`,
      secondaryNote: `${
        dataset.diningTables.filter((t) => t.status !== 'Libre' && t.total > 0).length
      } cuenta(s) abierta(s) ahora`,
    },
    {
      key: 'hoteleria',
      serviceKey: 'ms-hoteleria',
      category: 'Operación Especializada',
      title: 'Reporte de Hotelería y Estadías',
      shortTitle: 'Hotelería y Estadías',
      description:
        'Tasa de ocupación de habitaciones, historial de Check-Outs, noches alojadas y extras.',
      accentBg: '#eff6ff',
      accentFg: '#0369a1',
      metricBadge: `${dataset.stayHistory.length} Check-Outs · ${formatCop(
        dataset.stayHistory.reduce((s, h) => s + Number(h.grandTotal || 0), 0)
      )}`,
      secondaryNote: `${
        dataset.hotelRooms.filter((r) => r.status === 'Ocupada').length
      } / ${dataset.hotelRooms.length} habitaciones ocupadas`,
    },
    {
      key: 'taller',
      serviceKey: 'ms-taller',
      category: 'Operación Especializada',
      title: 'Reporte de Taller y Órdenes de Servicio',
      shortTitle: 'Taller Automotriz',
      description:
        'Órdenes de trabajo por vehículo y etapa, productividad de técnicos y comisiones.',
      accentBg: '#f1f5f9',
      accentFg: '#334155',
      metricBadge: `${dataset.workOrders.length} OT · ${formatCop(
        dataset.workOrders.reduce((s, o) => s + Number(o.totalEstimated || 0), 0)
      )}`,
      secondaryNote: `${dataset.settlements.length} liquidación(es) de técnicos`,
    },
    {
      key: 'bascula',
      serviceKey: 'ms-bascula',
      category: 'Inventario y Abastecimiento',
      title: 'Reporte de Báscula y Pesajes',
      shortTitle: 'Báscula y Pesajes',
      description:
        'Tiquetes de pesaje industrial, control bruto/tara y tonelaje neto movilizado.',
      accentBg: '#ecfeff',
      accentFg: '#0e7490',
      metricBadge: `${dataset.scaleTickets.length} pesajes · ${(
        dataset.scaleTickets.reduce((s, t) => s + Number(t.netKg || 0), 0) / 1000
      ).toFixed(2)} ton`,
      secondaryNote: 'Control camionero bruto, tara y neto',
    },
    {
      key: 'agenda',
      serviceKey: 'ms-agenda',
      category: 'Operación Especializada',
      title: 'Reporte de Agenda y Reservas',
      shortTitle: 'Agenda y Reservas',
      description:
        'Cumplimiento de citas programadas, asistencia y carga por profesional o especialidad.',
      accentBg: '#fdf4ff',
      accentFg: '#a21caf',
      metricBadge: `${dataset.appointments.length} cita(s) registrada(s)`,
      secondaryNote: 'Seguimiento por profesional y estado',
    },
    {
      key: 'taquilla',
      serviceKey: 'ms-taquilla',
      category: 'Operación Especializada',
      title: 'Reporte de Taquilla y Boletería',
      shortTitle: 'Taquilla y Boletería',
      description:
        'Boletas emitidas por evento y localidad, ocupación de aforo y recaudo en taquilla.',
      accentBg: '#fef2f2',
      accentFg: '#b91c1c',
      metricBadge: `${dataset.tickets.length} tiquetes · ${formatCop(
        dataset.tickets.reduce((s, t) => s + Number(t.total || 0), 0)
      )}`,
      secondaryNote: `${dataset.ticketingEvents.length} evento(s) configurado(s)`,
    },
    {
      key: 'nomina',
      serviceKey: 'ms-nomina',
      category: 'Comercial y Finanzas',
      title: 'Reporte de Personal y Nómina',
      shortTitle: 'Personal y Nómina',
      description:
        'Plantilla laboral activa, desprendibles liquidados, devengados, deducciones y neto.',
      accentBg: '#eff6ff',
      accentFg: '#1e40af',
      metricBadge: `${dataset.employees.length} empleados · ${formatCop(
        dataset.payrolls.reduce((s, p) => s + Number(p.netPay || 0), 0)
      )}`,
      secondaryNote: `${dataset.payrolls.length} colilla(s) liquidada(s)`,
    },
    {
      key: 'contabilidad',
      serviceKey: 'ms-contabilidad',
      category: 'Comercial y Finanzas',
      title: 'Reporte Contable y Balance PUC',
      shortTitle: 'Contabilidad y PUC',
      description:
        'Libro diario de comprobantes en partida doble y balance de prueba por cuenta PUC.',
      accentBg: '#f8fafc',
      accentFg: '#0f172a',
      metricBadge: `${dataset.vouchers.length} asientos · ${formatCop(
        dataset.vouchers.reduce((s, v) => s + Number(v.amount || 0), 0)
      )}`,
      secondaryNote: `${dataset.accountBalances.length} cuenta(s) PUC con saldo`,
    },
  ];

  return all.filter((item) => hasService(item.serviceKey));
}

export function filterHubSections(
  sections: ReportSectionMeta[],
  categoryPill: string,
  search: string
): ReportSectionMeta[] {
  const q = search.trim().toLowerCase();
  return sections.filter((sec) => {
    if (categoryPill !== 'ALL' && sec.category !== categoryPill) return false;
    if (!q) return true;
    return (
      sec.title.toLowerCase().includes(q) ||
      sec.description.toLowerCase().includes(q) ||
      sec.category.toLowerCase().includes(q)
    );
  });
}

export function extractHubCategories(sections: ReportSectionMeta[]): string[] {
  const set = new Set<string>();
  for (const sec of sections) set.add(sec.category);
  return Array.from(set);
}
