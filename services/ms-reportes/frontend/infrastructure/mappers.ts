import {
  EMPTY_DATASET,
  type AllModulesDataset,
  type ExecutiveReportState,
  type ExecutiveSnapshot,
  type RemoteAccountBalance,
  type RemoteAdjustmentNote,
  type RemoteAppointment,
  type RemoteBankMovement,
  type RemoteContract,
  type RemoteCustomer,
  type RemoteDiningTable,
  type RemoteEmployee,
  type RemoteExpense,
  type RemoteHotelRoom,
  type RemoteIncome,
  type RemoteInvoice,
  type RemoteKardexMovement,
  type RemoteOrderHistory,
  type RemotePayroll,
  type RemoteProduct,
  type RemotePurchaseOrder,
  type RemoteQuote,
  type RemoteReceivable,
  type RemoteScaleTicket,
  type RemoteSettlement,
  type RemoteStayHistory,
  type RemoteSupplier,
  type RemoteTicket,
  type RemoteTicketingEvent,
  type RemoteVoucher,
  type RemoteWorkOrder,
} from '../domain/models';

export interface ExecutiveApiDto {
  ok?: boolean;
  nextCode?: string;
  nextSnapshotCode?: string;
  snapshots?: ExecutiveSnapshot[];
}

export interface CreateSnapshotResponseDto {
  ok: boolean;
  snapshot: ExecutiveSnapshot;
}

interface ConsolidatedDatasetsDto {
  'ms-facturacion'?: {
    invoices?: RemoteInvoice[];
    adjustmentNotes?: RemoteAdjustmentNote[];
    quotes?: RemoteQuote[];
  };
  'ms-inventario'?: {
    products?: RemoteProduct[];
    kardex?: RemoteKardexMovement[];
  };
  'ms-clientes'?: {
    customers?: RemoteCustomer[];
    pendingInvoices?: RemoteReceivable[];
    contracts?: RemoteContract[];
  };
  'ms-caja'?: {
    cashIncomes?: number;
    digitalIncomes?: number;
    incomes?: RemoteIncome[];
    expenses?: RemoteExpense[];
    bankMovements?: RemoteBankMovement[];
  };
  'ms-compras'?: {
    orders?: RemotePurchaseOrder[];
    suppliers?: RemoteSupplier[];
  };
  'ms-comandas'?: {
    tables?: RemoteDiningTable[];
    orderHistory?: RemoteOrderHistory[];
  };
  'ms-hoteleria'?: {
    rooms?: RemoteHotelRoom[];
    stayHistory?: RemoteStayHistory[];
  };
  'ms-taller'?: {
    orders?: RemoteWorkOrder[];
    settlements?: RemoteSettlement[];
  };
  'ms-bascula'?: {
    tickets?: RemoteScaleTicket[];
  };
  'ms-agenda'?: {
    appointments?: RemoteAppointment[];
  };
  'ms-taquilla'?: {
    events?: RemoteTicketingEvent[];
    tickets?: RemoteTicket[];
  };
  'ms-nomina'?: {
    employees?: RemoteEmployee[];
    payrolls?: RemotePayroll[];
  };
  'ms-contabilidad'?: {
    vouchers?: RemoteVoucher[];
    balances?: RemoteAccountBalance[];
  };
}

export interface ConsolidatedApiDto {
  ok?: boolean;
  datasets?: ConsolidatedDatasetsDto;
}

export function mapExecutiveDto(dto: ExecutiveApiDto | null | undefined): ExecutiveReportState {
  return {
    nextSnapshotCode: dto?.nextSnapshotCode || dto?.nextCode || 'RPT-801',
    snapshots: Array.isArray(dto?.snapshots) ? dto.snapshots : [],
  };
}

export function mapConsolidatedDto(dto: ConsolidatedApiDto | null | undefined): AllModulesDataset {
  const ds = dto?.datasets;
  if (!ds) return EMPTY_DATASET;

  const pos = ds['ms-facturacion'];
  const inv = ds['ms-inventario'];
  const cli = ds['ms-clientes'];
  const caja = ds['ms-caja'];
  const cmp = ds['ms-compras'];
  const com = ds['ms-comandas'];
  const hot = ds['ms-hoteleria'];
  const tal = ds['ms-taller'];
  const bas = ds['ms-bascula'];
  const age = ds['ms-agenda'];
  const taq = ds['ms-taquilla'];
  const nom = ds['ms-nomina'];
  const cnt = ds['ms-contabilidad'];

  return {
    invoices: Array.isArray(pos?.invoices) ? pos.invoices : [],
    adjustmentNotes: Array.isArray(pos?.adjustmentNotes) ? pos.adjustmentNotes : [],
    quotes: Array.isArray(pos?.quotes) ? pos.quotes : [],
    products: Array.isArray(inv?.products) ? inv.products : [],
    kardex: Array.isArray(inv?.kardex) ? inv.kardex : [],
    customers: Array.isArray(cli?.customers) ? cli.customers : [],
    pendingInvoices: Array.isArray(cli?.pendingInvoices) ? cli.pendingInvoices : [],
    contracts: Array.isArray(cli?.contracts) ? cli.contracts : [],
    cashIncomes: Number(caja?.cashIncomes || 0),
    digitalIncomes: Number(caja?.digitalIncomes || 0),
    incomes: Array.isArray(caja?.incomes) ? caja.incomes : [],
    expenses: Array.isArray(caja?.expenses) ? caja.expenses : [],
    bankMovements: Array.isArray(caja?.bankMovements) ? caja.bankMovements : [],
    purchaseOrders: Array.isArray(cmp?.orders) ? cmp.orders : [],
    suppliers: Array.isArray(cmp?.suppliers) ? cmp.suppliers : [],
    diningTables: Array.isArray(com?.tables) ? com.tables : [],
    orderHistory: Array.isArray(com?.orderHistory) ? com.orderHistory : [],
    hotelRooms: Array.isArray(hot?.rooms) ? hot.rooms : [],
    stayHistory: Array.isArray(hot?.stayHistory) ? hot.stayHistory : [],
    workOrders: Array.isArray(tal?.orders) ? tal.orders : [],
    settlements: Array.isArray(tal?.settlements) ? tal.settlements : [],
    scaleTickets: Array.isArray(bas?.tickets) ? bas.tickets : [],
    appointments: Array.isArray(age?.appointments) ? age.appointments : [],
    ticketingEvents: Array.isArray(taq?.events) ? taq.events : [],
    tickets: Array.isArray(taq?.tickets) ? taq.tickets : [],
    employees: Array.isArray(nom?.employees) ? nom.employees : [],
    payrolls: Array.isArray(nom?.payrolls) ? nom.payrolls : [],
    vouchers: Array.isArray(cnt?.vouchers) ? cnt.vouchers : [],
    accountBalances: Array.isArray(cnt?.balances) ? cnt.balances : [],
  };
}
