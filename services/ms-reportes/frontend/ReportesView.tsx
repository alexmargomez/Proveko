import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  usePlatform,
  ModuleGate,
  PkAutoCodeInput,
  PkSimpleSelect,
  PkPrintButton,
  PkKpiRow,
  PkLiveHeader,
  PkTypeCards,
  PkModal,
  PkDistributionStrip,
  useAsyncAction,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import {
  AllModulesDataset,
  ExecutiveApiResponse,
  ExecutiveSnapshot,
  RemoteAccountBalance,
  RemoteAdjustmentNote,
  RemoteAppointment,
  RemoteBankMovement,
  RemoteContract,
  RemoteCustomer,
  RemoteDiningTable,
  RemoteEmployee,
  RemoteExpense,
  RemoteHotelRoom,
  RemoteIncome,
  RemoteInvoice,
  RemoteKardexMovement,
  RemoteOrderHistory,
  RemotePayroll,
  RemoteProduct,
  RemotePurchaseOrder,
  RemoteQuote,
  RemoteReceivable,
  RemoteScaleTicket,
  RemoteSettlement,
  RemoteStayHistory,
  RemoteSupplier,
  RemoteTicket,
  RemoteTicketingEvent,
  RemoteVoucher,
  RemoteWorkOrder,
  ReportSectionKey,
  ReportSectionMeta,
  formatDateTimeLabel,
} from './reportesTypes';
import { ReportCircleIcon } from './ReportCircleIcon';
import {
  CajaReportSection,
  ClientesReportSection,
  ComandasReportSection,
  ComprasReportSection,
  HoteleriaReportSection,
  InventarioReportSection,
  VentasReportSection,
} from './OperationalReportViews';
import {
  AgendaReportSection,
  BasculaReportSection,
  ContabilidadReportSection,
  NominaReportSection,
  TallerReportSection,
  TaquillaReportSection,
} from './SpecializedReportViews';

const VALID_MODULES = ['centro_reportes', 'cortes_ejecutivos'] as const;

const SNAPSHOT_TYPE_CARDS = [
  {
    key: 'turno',
    icon: '📊',
    title: 'Corte Operativo de Turno / Día',
    description: 'Congela ventas, recaudos, egresos de caja y alertas activas de la jornada.',
    badge: 'Diario',
  },
  {
    key: 'mensual',
    icon: '🏛️',
    title: 'Balance Ejecutivo de Gerencia',
    description: 'Estado consolidado de resultados operativos, utilidad neta y cartera activa.',
    badge: 'Gerencia',
  },
  {
    key: 'auditoria',
    icon: '🔍',
    title: 'Auditoría de Cartera e Inventario',
    description: 'Instantánea auditable sobre capital valorizado en bodega y cuentas por cobrar.',
    badge: 'Control',
  },
];

const EMPTY_DATASET: AllModulesDataset = {
  invoices: [],
  adjustmentNotes: [],
  quotes: [],
  products: [],
  kardex: [],
  customers: [],
  pendingInvoices: [],
  contracts: [],
  cashIncomes: 0,
  digitalIncomes: 0,
  incomes: [],
  expenses: [],
  bankMovements: [],
  purchaseOrders: [],
  suppliers: [],
  diningTables: [],
  orderHistory: [],
  hotelRooms: [],
  stayHistory: [],
  workOrders: [],
  settlements: [],
  scaleTickets: [],
  appointments: [],
  ticketingEvents: [],
  tickets: [],
  employees: [],
  payrolls: [],
  vouchers: [],
  accountBalances: [],
};

export const ReportesView: React.FC = () => {
  const {
    activeModuleKey,
    setActiveModuleKey,
    navigateTo,
    apiGet,
    apiPost,
    toast,
    hasService,
    hasModule,
    hasFeature,
    incomingPayload,
    clearIncomingPayload,
  } = usePlatform();
  const { busy, run } = useAsyncAction();

  const [selectedSection, setSelectedSection] = useState<ReportSectionKey | null>(null);
  const [hubCategoryPill, setHubCategoryPill] = useState<string>('ALL');
  const [hubSearch, setHubSearch] = useState('');

  const [dataset, setDataset] = useState<AllModulesDataset>(EMPTY_DATASET);
  const [nextSnapshotCode, setNextSnapshotCode] = useState('RPT-801');
  const [snapshots, setSnapshots] = useState<ExecutiveSnapshot[]>([]);
  const [snapshotModalOpen, setSnapshotModalOpen] = useState(false);
  const [snapshotTypeKey, setSnapshotTypeKey] = useState<string>('turno');
  const [snapshotNotes, setSnapshotNotes] = useState('Cierre ejecutivo consolidado del turno');

  const canExportCsv = hasFeature('centro_reportes', 'exportacion_ejecutiva_csv') || true;

  const hasFacturacion = hasService('ms-facturacion');
  const hasInventario = hasService('ms-inventario');
  const hasClientes = hasService('ms-clientes');
  const hasCaja = hasService('ms-caja');
  const hasCompras = hasService('ms-compras');
  const hasComandas = hasService('ms-comandas');
  const hasHoteleria = hasService('ms-hoteleria');
  const hasTaller = hasService('ms-taller');
  const hasBascula = hasService('ms-bascula');
  const hasAgenda = hasService('ms-agenda');
  const hasTaquilla = hasService('ms-taquilla');
  const hasNomina = hasService('ms-nomina');
  const hasContabilidad = hasService('ms-contabilidad');

  const currentModule =
    (VALID_MODULES as readonly string[]).includes(activeModuleKey) && hasModule(activeModuleKey)
      ? activeModuleKey
      : VALID_MODULES.find((m) => hasModule(m)) || 'centro_reportes';

  const reload = useCallback(async () => {
    const [
      execRes,
      posRes,
      invRes,
      cliRes,
      cajaRes,
      cmpRes,
      comRes,
      hotRes,
      talRes,
      basRes,
      ageRes,
      taqRes,
      nomRes,
      cntRes,
    ] = await Promise.allSettled([
      apiGet<ExecutiveApiResponse>('/api/v1/reportes/executive'),
      hasFacturacion
        ? apiGet<{
            invoices?: RemoteInvoice[];
            adjustmentNotes?: RemoteAdjustmentNote[];
            quotes?: RemoteQuote[];
          }>('/api/v1/facturacion/pos-state')
        : Promise.resolve(null),
      hasInventario
        ? apiGet<{ products?: RemoteProduct[]; kardex?: RemoteKardexMovement[] }>(
            '/api/v1/inventario/all'
          )
        : Promise.resolve(null),
      hasClientes
        ? apiGet<{
            customers?: RemoteCustomer[];
            pendingInvoices?: RemoteReceivable[];
            contracts?: RemoteContract[];
          }>('/api/v1/clientes/all')
        : Promise.resolve(null),
      hasCaja
        ? apiGet<{
            cashIncomes?: number;
            digitalIncomes?: number;
            incomes?: RemoteIncome[];
            expenses?: RemoteExpense[];
            bankMovements?: RemoteBankMovement[];
          }>('/api/v1/caja/summary')
        : Promise.resolve(null),
      hasCompras
        ? apiGet<{ orders?: RemotePurchaseOrder[]; suppliers?: RemoteSupplier[] }>(
            '/api/v1/compras/all'
          )
        : Promise.resolve(null),
      hasComandas
        ? apiGet<{ tables?: RemoteDiningTable[]; orderHistory?: RemoteOrderHistory[] }>(
            '/api/v1/comandas/tables'
          )
        : Promise.resolve(null),
      hasHoteleria
        ? apiGet<{ rooms?: RemoteHotelRoom[]; stayHistory?: RemoteStayHistory[] }>(
            '/api/v1/hoteleria/rooms'
          )
        : Promise.resolve(null),
      hasTaller
        ? apiGet<{ orders?: RemoteWorkOrder[]; settlements?: RemoteSettlement[] }>(
            '/api/v1/taller/all'
          )
        : Promise.resolve(null),
      hasBascula
        ? apiGet<{ tickets?: RemoteScaleTicket[] }>('/api/v1/bascula/all')
        : Promise.resolve(null),
      hasAgenda
        ? apiGet<{ appointments?: RemoteAppointment[] }>('/api/v1/agenda/all')
        : Promise.resolve(null),
      hasTaquilla
        ? apiGet<{ events?: RemoteTicketingEvent[]; tickets?: RemoteTicket[] }>(
            '/api/v1/taquilla/all'
          )
        : Promise.resolve(null),
      hasNomina
        ? apiGet<{ employees?: RemoteEmployee[]; payrolls?: RemotePayroll[] }>(
            '/api/v1/nomina/all'
          )
        : Promise.resolve(null),
      hasContabilidad
        ? apiGet<{ vouchers?: RemoteVoucher[]; balances?: RemoteAccountBalance[] }>(
            '/api/v1/contabilidad/all'
          )
        : Promise.resolve(null),
    ]);

    if (execRes.status === 'fulfilled' && execRes.value) {
      setNextSnapshotCode(
        execRes.value.nextSnapshotCode || execRes.value.nextCode || 'RPT-801'
      );
      setSnapshots(execRes.value.snapshots || []);
    }

    setDataset({
      invoices: posRes.status === 'fulfilled' && posRes.value?.invoices ? posRes.value.invoices : [],
      adjustmentNotes:
        posRes.status === 'fulfilled' && posRes.value?.adjustmentNotes
          ? posRes.value.adjustmentNotes
          : [],
      quotes: posRes.status === 'fulfilled' && posRes.value?.quotes ? posRes.value.quotes : [],
      products: invRes.status === 'fulfilled' && invRes.value?.products ? invRes.value.products : [],
      kardex: invRes.status === 'fulfilled' && invRes.value?.kardex ? invRes.value.kardex : [],
      customers:
        cliRes.status === 'fulfilled' && cliRes.value?.customers ? cliRes.value.customers : [],
      pendingInvoices:
        cliRes.status === 'fulfilled' && cliRes.value?.pendingInvoices
          ? cliRes.value.pendingInvoices
          : [],
      contracts:
        cliRes.status === 'fulfilled' && cliRes.value?.contracts ? cliRes.value.contracts : [],
      cashIncomes:
        cajaRes.status === 'fulfilled' && cajaRes.value ? Number(cajaRes.value.cashIncomes || 0) : 0,
      digitalIncomes:
        cajaRes.status === 'fulfilled' && cajaRes.value
          ? Number(cajaRes.value.digitalIncomes || 0)
          : 0,
      incomes: cajaRes.status === 'fulfilled' && cajaRes.value?.incomes ? cajaRes.value.incomes : [],
      expenses:
        cajaRes.status === 'fulfilled' && cajaRes.value?.expenses ? cajaRes.value.expenses : [],
      bankMovements:
        cajaRes.status === 'fulfilled' && cajaRes.value?.bankMovements
          ? cajaRes.value.bankMovements
          : [],
      purchaseOrders:
        cmpRes.status === 'fulfilled' && cmpRes.value?.orders ? cmpRes.value.orders : [],
      suppliers:
        cmpRes.status === 'fulfilled' && cmpRes.value?.suppliers ? cmpRes.value.suppliers : [],
      diningTables:
        comRes.status === 'fulfilled' && comRes.value?.tables ? comRes.value.tables : [],
      orderHistory:
        comRes.status === 'fulfilled' && comRes.value?.orderHistory ? comRes.value.orderHistory : [],
      hotelRooms: hotRes.status === 'fulfilled' && hotRes.value?.rooms ? hotRes.value.rooms : [],
      stayHistory:
        hotRes.status === 'fulfilled' && hotRes.value?.stayHistory ? hotRes.value.stayHistory : [],
      workOrders: talRes.status === 'fulfilled' && talRes.value?.orders ? talRes.value.orders : [],
      settlements:
        talRes.status === 'fulfilled' && talRes.value?.settlements ? talRes.value.settlements : [],
      scaleTickets:
        basRes.status === 'fulfilled' && basRes.value?.tickets ? basRes.value.tickets : [],
      appointments:
        ageRes.status === 'fulfilled' && ageRes.value?.appointments ? ageRes.value.appointments : [],
      ticketingEvents:
        taqRes.status === 'fulfilled' && taqRes.value?.events ? taqRes.value.events : [],
      tickets: taqRes.status === 'fulfilled' && taqRes.value?.tickets ? taqRes.value.tickets : [],
      employees:
        nomRes.status === 'fulfilled' && nomRes.value?.employees ? nomRes.value.employees : [],
      payrolls: nomRes.status === 'fulfilled' && nomRes.value?.payrolls ? nomRes.value.payrolls : [],
      vouchers: cntRes.status === 'fulfilled' && cntRes.value?.vouchers ? cntRes.value.vouchers : [],
      accountBalances:
        cntRes.status === 'fulfilled' && cntRes.value?.balances ? cntRes.value.balances : [],
    });
  }, [
    apiGet,
    hasFacturacion,
    hasInventario,
    hasClientes,
    hasCaja,
    hasCompras,
    hasComandas,
    hasHoteleria,
    hasTaller,
    hasBascula,
    hasAgenda,
    hasTaquilla,
    hasNomina,
    hasContabilidad,
  ]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (currentModule === 'cortes_ejecutivos') {
      setSelectedSection(null);
    }
  }, [currentModule]);

  useEffect(() => {
    if (!incomingPayload) return;
    if (typeof incomingPayload.section === 'string') {
      setSelectedSection(incomingPayload.section as ReportSectionKey);
      setActiveModuleKey('centro_reportes');
    }
    clearIncomingPayload();
  }, [incomingPayload, clearIncomingPayload, setActiveModuleKey]);

  const financialSummary = useMemo(() => {
    const confirmedInv = dataset.invoices.filter(
      (iv) => (iv.docStatus || 'CONFIRMADA').toUpperCase() !== 'BORRADOR'
    );
    const totalSales = confirmedInv.reduce((s, iv) => s + Number(iv.total || 0), 0);
    const invPaid = confirmedInv.reduce((s, iv) => s + Number(iv.amountPaid || 0), 0);
    const invCxc = confirmedInv.reduce((s, iv) => s + Number(iv.pendingBalance || 0), 0);
    const cliCxc = dataset.customers.reduce(
      (s, c) => s + Math.max(0, Number(c.currentDebt ?? c.balance ?? 0)),
      0
    );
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
  }, [dataset, hasFacturacion]);

  const enabledSections = useMemo<ReportSectionMeta[]>(() => {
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
  }, [dataset, financialSummary, hasService]);

  useEffect(() => {
    if (selectedSection && !enabledSections.some((s) => s.key === selectedSection)) {
      setSelectedSection(null);
    }
  }, [selectedSection, enabledSections]);

  const filteredHubSections = useMemo(() => {
    const q = hubSearch.trim().toLowerCase();
    return enabledSections.filter((sec) => {
      if (hubCategoryPill !== 'ALL' && sec.category !== hubCategoryPill) return false;
      if (!q) return true;
      return (
        sec.title.toLowerCase().includes(q) ||
        sec.description.toLowerCase().includes(q) ||
        sec.category.toLowerCase().includes(q)
      );
    });
  }, [enabledSections, hubCategoryPill, hubSearch]);

  const hubCategories = useMemo(() => {
    const set = new Set<string>();
    for (const s of enabledSections) set.add(s.category);
    return Array.from(set);
  }, [enabledSections]);

  const handleSelectSnapshotType = (key: string) => {
    setSnapshotTypeKey(key);
    if (key === 'turno') {
      setSnapshotNotes('Cierre ejecutivo consolidado del turno operativo');
    } else if (key === 'mensual') {
      setSnapshotNotes('Balance gerencial consolidado para comité directivo');
    } else {
      setSnapshotNotes('Auditoría interna de cartera CxC e inventario valorizado');
    }
  };

  const handleSaveSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      try {
        const res = await apiPost<{ ok: boolean; snapshot: ExecutiveSnapshot }>(
          '/api/v1/reportes/snapshots',
          {
            totalSales: financialSummary.totalSales,
            totalCollected: financialSummary.totalCollected,
            totalPendingReceivables: financialSummary.totalPendingReceivables,
            totalExpenses: financialSummary.totalExpenses,
            netOperatingProfit: financialSummary.netOperatingProfit,
            inventoryCostValue: financialSummary.inventoryCostValue,
            inventorySaleValue: financialSummary.inventorySaleValue,
            lowStockCount: financialSummary.lowStockCount,
            customersCount: financialSummary.customersCount,
            notes: snapshotNotes.trim() || 'Corte ejecutivo consolidado',
          }
        );
        toast(`Corte gerencial ${res.snapshot.code} guardado en histórico`);
        setSnapshotModalOpen(false);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible guardar el corte ejecutivo');
      }
    });
  };

  const buildBalancePrintPayload = (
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
  ): Record<string, unknown> => ({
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
  });

  const renderSelectedApartment = () => {
    if (!selectedSection) return null;
    const activeMeta = enabledSections.find((s) => s.key === selectedSection);
    if (!activeMeta) return null;

    const commonProps = {
      data: dataset,
      canExportCsv,
      onRefresh: () => void reload(),
      onOpenModule: () => navigateTo(activeMeta.serviceKey),
    };

    return (
      <div className="pk-stack">
        <div
          className="pk-card"
          style={{
            padding: '10px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={() => setSelectedSection(null)}
            >
              ← Todos los Apartados ({enabledSections.length})
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ReportCircleIcon
                section={activeMeta.key}
                bg={activeMeta.accentBg}
                fg={activeMeta.accentFg}
                size={32}
              />
              <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--pk-navy)' }}>
                {activeMeta.shortTitle}
              </span>
            </div>
          </div>

          {enabledSections.length > 1 && (
            <div style={{ minWidth: 'min(100%, 250px)' }}>
              <PkSimpleSelect
                compact
                ariaLabel="Cambiar apartado de reporte"
                value={selectedSection}
                onChange={(next) => setSelectedSection(next as ReportSectionKey)}
                options={enabledSections.map((s) => ({
                  value: s.key,
                  label: s.shortTitle,
                  sublabel: s.category,
                }))}
              />
            </div>
          )}
        </div>

        {selectedSection === 'ventas' && <VentasReportSection {...commonProps} />}
        {selectedSection === 'inventario' && <InventarioReportSection {...commonProps} />}
        {selectedSection === 'clientes' && <ClientesReportSection {...commonProps} />}
        {selectedSection === 'caja' && <CajaReportSection {...commonProps} />}
        {selectedSection === 'compras' && <ComprasReportSection {...commonProps} />}
        {selectedSection === 'comandas' && <ComandasReportSection {...commonProps} />}
        {selectedSection === 'hoteleria' && <HoteleriaReportSection {...commonProps} />}
        {selectedSection === 'taller' && <TallerReportSection {...commonProps} />}
        {selectedSection === 'bascula' && <BasculaReportSection {...commonProps} />}
        {selectedSection === 'agenda' && <AgendaReportSection {...commonProps} />}
        {selectedSection === 'taquilla' && <TaquillaReportSection {...commonProps} />}
        {selectedSection === 'nomina' && <NominaReportSection {...commonProps} />}
        {selectedSection === 'contabilidad' && <ContabilidadReportSection {...commonProps} />}
      </div>
    );
  };

  return (
    <ModuleGate module={currentModule}>
      {currentModule === 'cortes_ejecutivos' ? (
        <div className="pk-stack">
          <PkLiveHeader
            title="Balance General Consolidado y Cortes Históricos"
            subtitle="Resumen financiero transversal de los módulos habilitados e historial inmutable de cierres gerenciales."
            primaryActionLabel="+ Guardar Corte Gerencial"
            onPrimaryAction={() => setSnapshotModalOpen(true)}
            extraActions={
              <div className="pk-row-actions">
                <button
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  onClick={() => void reload()}
                >
                  Actualizar
                </button>
                {canExportCsv && (
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    onClick={() =>
                      downloadCsvUtf8(
                        `cortes_gerenciales_${new Date().toISOString().slice(0, 10)}.csv`,
                        [
                          'Corte',
                          'Fecha',
                          'Ventas',
                          'Recaudado',
                          'Cartera CxC',
                          'Egresos',
                          'Utilidad Operativa',
                          'Inventario Costo',
                          'Observaciones',
                        ],
                        snapshots.map((s) => [
                          s.code,
                          s.createdAt,
                          s.totalSales,
                          s.totalCollected,
                          s.totalPendingReceivables,
                          s.totalExpenses,
                          s.netOperatingProfit,
                          s.inventoryCostValue,
                          s.notes,
                        ])
                      )
                    }
                  >
                    CSV Cortes
                  </button>
                )}
                <PkPrintButton
                  label="Imprimir Balance"
                  variant="primary"
                  payload={buildBalancePrintPayload(
                    `BAL-${new Date().toISOString().slice(0, 10)}`,
                    new Date().toISOString().slice(0, 16).replace('T', ' '),
                    financialSummary
                  )}
                />
              </div>
            }
          />

          <PkKpiRow
            items={[
              ...(hasFacturacion
                ? [
                    {
                      label: 'Ventas Facturadas',
                      value: formatCop(financialSummary.totalSales),
                      color: 'var(--pk-primary)',
                    },
                  ]
                : []),
              ...(hasFacturacion || hasCaja
                ? [
                    {
                      label: 'Recaudo Ingresado',
                      value: formatCop(financialSummary.totalCollected),
                      color: 'var(--pk-emerald)',
                    },
                  ]
                : []),
              ...(hasClientes || hasFacturacion
                ? [
                    {
                      label: 'Cartera por Cobrar',
                      value: formatCop(financialSummary.totalPendingReceivables),
                      color: 'var(--pk-amber)',
                    },
                  ]
                : []),
              ...(hasCaja
                ? [
                    {
                      label: 'Gastos y Egresos',
                      value: formatCop(financialSummary.totalExpenses),
                      color: 'var(--pk-rose)',
                    },
                  ]
                : []),
              ...(hasFacturacion || hasCaja
                ? [
                    {
                      label: 'Resultado Operativo',
                      value: formatCop(financialSummary.netOperatingProfit),
                      color:
                        financialSummary.netOperatingProfit >= 0
                          ? 'var(--pk-emerald)'
                          : 'var(--pk-rose)',
                    },
                  ]
                : []),
              ...(hasInventario
                ? [
                    {
                      label: 'Inventario a Costo',
                      value: formatCop(financialSummary.inventoryCostValue),
                      color: 'var(--pk-navy)',
                    },
                  ]
                : []),
            ]}
          />

          {(hasFacturacion || hasCaja) && (
            <PkDistributionStrip
              title="Composición de Liquidez Consolidada"
              segments={[
                {
                  label: 'Efectivo Recaudado',
                  value: Math.max(financialSummary.cashCollected, 0),
                  displayValue: formatCop(financialSummary.cashCollected),
                  color: '#10b981',
                },
                {
                  label: 'Bancos y Medios Digitales',
                  value: Math.max(financialSummary.digitalCollected, 0),
                  displayValue: formatCop(financialSummary.digitalCollected),
                  color: '#0284c7',
                },
                {
                  label: 'Cartera CxC Pendiente',
                  value: Math.max(financialSummary.totalPendingReceivables, 0),
                  displayValue: formatCop(financialSummary.totalPendingReceivables),
                  color: '#f59e0b',
                },
              ]}
            />
          )}

          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">
                Historial de Cortes Gerenciales Guardados ({snapshots.length})
              </div>
              <span className="pk-badge pk-badge-blue">Próximo corte: {nextSnapshotCode}</span>
            </div>
            <div className="pk-card-body">
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Fecha / Responsable</th>
                      <th>Ventas</th>
                      <th>Recaudo</th>
                      <th>Egresos</th>
                      <th>Utilidad</th>
                      <th>Observaciones</th>
                      <th>Impresión</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshots.map((s) => (
                      <tr key={s.id}>
                        <td style={{ fontWeight: 800 }}>{s.code}</td>
                        <td>
                          <div>{formatDateTimeLabel(s.createdAt)}</div>
                          <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                            Por: {s.createdBy}
                          </div>
                        </td>
                        <td>{formatCop(s.totalSales)}</td>
                        <td style={{ color: 'var(--pk-emerald)', fontWeight: 700 }}>
                          {formatCop(s.totalCollected)}
                        </td>
                        <td style={{ color: 'var(--pk-rose)' }}>{formatCop(s.totalExpenses)}</td>
                        <td style={{ fontWeight: 800 }}>{formatCop(s.netOperatingProfit)}</td>
                        <td style={{ fontSize: 12.5 }}>{s.notes}</td>
                        <td>
                          <PkPrintButton
                            label="Imprimir"
                            payload={buildBalancePrintPayload(
                              s.code,
                              formatDateTimeLabel(s.createdAt),
                              s
                            )}
                          />
                        </td>
                      </tr>
                    ))}
                    {snapshots.length === 0 && (
                      <tr>
                        <td
                          colSpan={8}
                          style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}
                        >
                          Aún no se han congelado cortes gerenciales. Usa &quot;+ Guardar Corte Gerencial&quot; para registrar una instantánea auditable en el tiempo.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : selectedSection ? (
        renderSelectedApartment()
      ) : (
        <div className="pk-stack">
          <PkLiveHeader
            title="Centro de Reportes por Área"
            subtitle="Ingresa al apartado específico de cada módulo habilitado en tu empresa para consultar métricas, filtrar fechas, exportar CSV o imprimir."
            pills={[
              { key: 'ALL', label: 'Todos los Apartados', count: enabledSections.length },
              ...hubCategories.map((cat) => ({
                key: cat,
                label: cat,
                count: enabledSections.filter((s) => s.category === cat).length,
              })),
            ]}
            activePill={hubCategoryPill}
            onPillChange={setHubCategoryPill}
            extraActions={
              <div className="pk-row-actions">
                <input
                  className="pk-input"
                  style={{ minWidth: 'min(100%, 230px)', minHeight: 38 }}
                  placeholder="Buscar reporte (ventas, inventario, clientes...)"
                  value={hubSearch}
                  onChange={(e) => setHubSearch(e.target.value)}
                />
                <button
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  onClick={() => void reload()}
                >
                  Actualizar
                </button>
              </div>
            }
          />

          {filteredHubSections.length === 0 ? (
            <div className="pk-card">
              <div
                className="pk-card-body"
                style={{ textAlign: 'center', padding: 36, color: 'var(--pk-muted)' }}
              >
                {enabledSections.length === 0
                  ? 'No tienes módulos operativos activos para generar reportes. Activa módulos como Facturación, Inventario o Clientes para habilitar sus reportes automáticamente.'
                  : 'No se encontraron apartados de reportes que coincidan con tu búsqueda.'}
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))',
                gap: 16,
              }}
            >
              {filteredHubSections.map((sec) => (
                <div
                  key={sec.key}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedSection(sec.key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedSection(sec.key);
                    }
                  }}
                  className="pk-card"
                  style={{
                    cursor: 'pointer',
                    padding: 18,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 14,
                    transition: 'border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                      }}
                    >
                      <ReportCircleIcon
                        section={sec.key}
                        bg={sec.accentBg}
                        fg={sec.accentFg}
                        size={44}
                      />
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 700,
                          padding: '4px 10px',
                          borderRadius: 999,
                          background: sec.accentBg,
                          color: sec.accentFg,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {sec.metricBadge}
                      </span>
                    </div>

                    <div>
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 800,
                          color: 'var(--pk-navy)',
                          marginBottom: 4,
                        }}
                      >
                        {sec.title}
                      </div>
                      <div
                        style={{
                          fontSize: 12.5,
                          color: '#475569',
                          lineHeight: 1.45,
                        }}
                      >
                        {sec.description}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: 12,
                      borderTop: '1px solid #f1f5f9',
                      fontSize: 12,
                      gap: 8,
                    }}
                  >
                    <span style={{ color: 'var(--pk-muted)' }}>{sec.secondaryNote}</span>
                    <span style={{ fontWeight: 800, color: 'var(--pk-primary)', flexShrink: 0 }}>
                      Abrir →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <PkModal
        open={snapshotModalOpen}
        maxWidth={680}
        title={`Guardar Corte Gerencial (${nextSnapshotCode})`}
        onClose={() => setSnapshotModalOpen(false)}
      >
        <form onSubmit={handleSaveSnapshot} className="pk-stack" style={{ gap: 16 }}>
          <PkTypeCards
            label="Tipo de Corte Histórico"
            options={SNAPSHOT_TYPE_CARDS}
            value={snapshotTypeKey}
            onChange={handleSelectSnapshotType}
          />

          <div className="pk-form-grid cols-2">
            <PkAutoCodeInput label="Consecutivo de Corte" value={nextSnapshotCode} />
            <div className="pk-field">
              <label>Utilidad Operativa Estimada</label>
              <input
                readOnly
                value={formatCop(financialSummary.netOperatingProfit)}
                style={{ fontWeight: 800 }}
              />
            </div>
            <div className="pk-field pk-col-span-full">
              <label>Observaciones de Auditoría / Cierre *</label>
              <input
                required
                value={snapshotNotes}
                onChange={(e) => setSnapshotNotes(e.target.value)}
                placeholder="Ej: Cierre operativo verificado de fin de jornada"
              />
            </div>
          </div>

          <div className="pk-form-actions">
            <button
              type="button"
              className="pk-btn pk-btn-outline"
              disabled={busy}
              onClick={() => setSnapshotModalOpen(false)}
            >
              Cancelar
            </button>
            <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
              {busy ? 'Guardando...' : 'Guardar Corte en Histórico'}
            </button>
          </div>
        </form>
      </PkModal>
    </ModuleGate>
  );
};

export default ReportesView;
