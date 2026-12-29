import type {
  RemoteAdjustmentNote,
  RemoteBankMovement,
  RemoteContract,
  RemoteCustomer,
  RemoteDiningTable,
  RemoteExpense,
  RemoteHotelRoom,
  RemoteIncome,
  RemoteInvoice,
  RemoteKardexMovement,
  RemoteOrderHistory,
  RemoteProduct,
  RemotePurchaseOrder,
  RemoteQuote,
  RemoteReceivable,
  RemoteStayHistory,
  RemoteSupplier,
} from './operationalModels';
import type {
  RemoteAccountBalance,
  RemoteAppointment,
  RemoteEmployee,
  RemotePayroll,
  RemoteScaleTicket,
  RemoteSettlement,
  RemoteTicket,
  RemoteTicketingEvent,
  RemoteVoucher,
  RemoteWorkOrder,
} from './specializedModels';

export * from './operationalModels';
export * from './specializedModels';

export type ReportSectionKey =
  | 'ventas'
  | 'inventario'
  | 'clientes'
  | 'caja'
  | 'compras'
  | 'comandas'
  | 'hoteleria'
  | 'taller'
  | 'bascula'
  | 'agenda'
  | 'taquilla'
  | 'nomina'
  | 'contabilidad';

export const VALID_REPORT_MODULES = ['centro_reportes', 'cortes_ejecutivos'] as const;
export type ReportModuleKey = (typeof VALID_REPORT_MODULES)[number];

export interface ExecutiveSnapshot {
  id: string;
  code: string;
  totalSales: number;
  totalCollected: number;
  totalPendingReceivables: number;
  totalExpenses: number;
  netOperatingProfit: number;
  inventoryCostValue: number;
  inventorySaleValue: number;
  lowStockCount: number;
  customersCount: number;
  notes: string;
  createdBy: string;
  createdAt: string;
}

export interface ExecutiveReportState {
  nextSnapshotCode: string;
  snapshots: ExecutiveSnapshot[];
}

export interface CreateSnapshotInput {
  totalSales: number;
  totalCollected: number;
  totalPendingReceivables: number;
  totalExpenses: number;
  netOperatingProfit: number;
  inventoryCostValue: number;
  inventorySaleValue: number;
  lowStockCount: number;
  customersCount: number;
  notes: string;
}

export interface FinancialSummary {
  confirmedCount: number;
  totalSales: number;
  totalCollected: number;
  cashCollected: number;
  digitalCollected: number;
  totalPendingReceivables: number;
  totalExpenses: number;
  netOperatingProfit: number;
  inventoryCostValue: number;
  inventorySaleValue: number;
  lowStockCount: number;
  customersCount: number;
}

export interface AllModulesDataset {
  invoices: RemoteInvoice[];
  adjustmentNotes: RemoteAdjustmentNote[];
  quotes: RemoteQuote[];
  products: RemoteProduct[];
  kardex: RemoteKardexMovement[];
  customers: RemoteCustomer[];
  pendingInvoices: RemoteReceivable[];
  contracts: RemoteContract[];
  cashIncomes: number;
  digitalIncomes: number;
  incomes: RemoteIncome[];
  expenses: RemoteExpense[];
  bankMovements: RemoteBankMovement[];
  purchaseOrders: RemotePurchaseOrder[];
  suppliers: RemoteSupplier[];
  diningTables: RemoteDiningTable[];
  orderHistory: RemoteOrderHistory[];
  hotelRooms: RemoteHotelRoom[];
  stayHistory: RemoteStayHistory[];
  workOrders: RemoteWorkOrder[];
  settlements: RemoteSettlement[];
  scaleTickets: RemoteScaleTicket[];
  appointments: RemoteAppointment[];
  ticketingEvents: RemoteTicketingEvent[];
  tickets: RemoteTicket[];
  employees: RemoteEmployee[];
  payrolls: RemotePayroll[];
  vouchers: RemoteVoucher[];
  accountBalances: RemoteAccountBalance[];
}

export interface ReportSectionMeta {
  key: ReportSectionKey;
  serviceKey: string;
  category: 'Comercial y Finanzas' | 'Inventario y Abastecimiento' | 'Operación Especializada';
  title: string;
  shortTitle: string;
  description: string;
  accentBg: string;
  accentFg: string;
  metricBadge: string;
  secondaryNote: string;
}

export interface SnapshotTypeOption {
  key: string;
  icon: string;
  title: string;
  description: string;
  badge: string;
}

export const SNAPSHOT_TYPE_CARDS: SnapshotTypeOption[] = [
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

export const EMPTY_DATASET: AllModulesDataset = {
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
