import { formatCop } from '@platform/ui-sdk';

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

export interface ExecutiveApiResponse {
  ok: boolean;
  nextCode?: string;
  nextSnapshotCode?: string;
  totalSales: number;
  totalCollected: number;
  totalPendingReceivables: number;
  totalExpenses: number;
  netOperatingProfit: number;
  inventoryCostValue: number;
  inventorySaleValue: number;
  lowStockCount: number;
  customersCount: number;
  snapshots?: ExecutiveSnapshot[];
}

export interface RemoteInvoice {
  id: string;
  code?: string;
  issueDate?: string;
  date?: string;
  createdAt?: string;
  docStatus?: string;
  dianStage?: string;
  cufe?: string;
  customerName: string;
  customerNit?: string;
  paymentMethod?: string;
  subtotal?: number;
  discountTotal?: number;
  taxTotal?: number;
  total: number;
  amountPaid: number;
  pendingBalance: number;
  status?: string;
  actor?: string;
}

export interface RemoteAdjustmentNote {
  id: string;
  noteKind?: string;
  invoiceId: string;
  issueDate: string;
  customerName: string;
  reasonDescription?: string;
  total: number;
  docStatus?: string;
}

export interface RemoteQuote {
  id: string;
  createdAt: string;
  customerName: string;
  customerNit?: string;
  validUntil?: string;
  total: number;
  status?: string;
}

export interface RemoteProduct {
  id: string;
  code: string;
  name: string;
  category: string;
  warehouseName?: string;
  supplierName?: string;
  stock: number;
  minStock: number;
  costPrice: number;
  salePrice: number;
  lotCode?: string;
}

export interface RemoteKardexMovement {
  id: string;
  date: string;
  type: string;
  productCode: string;
  productName: string;
  warehouseName?: string;
  qty: number;
  unitCost: number;
  balanceAfter: number;
  reference?: string;
}

export interface RemoteCustomer {
  id: string;
  code?: string;
  name: string;
  nit: string;
  phone?: string;
  email?: string;
  contractCode?: string;
  tariffName?: string;
  creditLimit?: number;
  currentDebt?: number;
  balance?: number;
}

export interface RemoteReceivable {
  invoiceId: string;
  invoiceNumber: string;
  issueDate: string;
  customerName: string;
  customerNit: string;
  invoiceTotal: number;
  pendingBalance: number;
}

export interface RemoteContract {
  id: string;
  code: string;
  name: string;
  entityNit: string;
  budgetCeiling: number;
  consumedAmount: number;
  availableBalance: number;
}

export interface RemoteIncome {
  id: string;
  code?: string;
  date?: string;
  createdAt?: string;
  concept?: string;
  customerName?: string;
  paymentMethod?: string;
  channel?: string;
  amount: number;
}

export interface RemoteExpense {
  id: string;
  code?: string;
  date?: string;
  createdAt?: string;
  category: string;
  description: string;
  paymentSource?: string;
  responsible?: string;
  amount: number;
}

export interface RemoteBankMovement {
  id: string;
  code?: string;
  date?: string;
  accountName?: string;
  bankName?: string;
  movementType?: string;
  type?: string;
  concept?: string;
  reference?: string;
  amount: number;
}

export interface RemotePurchaseOrder {
  id: string;
  code: string;
  supplierName: string;
  supplierNit: string;
  productCode: string;
  productName: string;
  warehouseName: string;
  qty: number;
  unitCost: number;
  totalCost: number;
  status: string;
  createdAt: string;
}

export interface RemoteSupplier {
  id: string;
  code: string;
  nit: string;
  name: string;
  city: string;
  phone: string;
}

export interface RemoteDiningTable {
  id: string;
  name: string;
  zone: string;
  waiter: string;
  status: string;
  orderCode?: string;
  channel?: string;
  orderStage?: string;
  customerName?: string;
  openedAt?: string;
  total: number;
  items?: Array<{ name: string; qty: number; price: number }>;
}

export interface RemoteOrderHistory {
  id: string;
  orderCode: string;
  channel: string;
  tableName: string;
  zone: string;
  waiter: string;
  customerName?: string;
  openedAt?: string;
  closedAt: string;
  invoiceNumber: string;
  total: number;
  items?: Array<{ name: string; qty: number; price: number }>;
}

export interface RemoteHotelRoom {
  id: string;
  roomNumber: string;
  roomType: string;
  floor: string;
  nightlyRate: number;
  status: string;
  checkInCode: string;
  guestName: string;
  checkInDate: string;
  nights: number;
  extrasTotal: number;
}

export interface RemoteStayHistory {
  id: string;
  checkInCode: string;
  roomNumber: string;
  roomType: string;
  floor: string;
  guestName: string;
  guestDoc: string;
  checkInDate: string;
  checkOutAt: string;
  nights: number;
  lodgingTotal: number;
  extrasTotal: number;
  grandTotal: number;
  invoiceNumber: string;
}

export interface RemoteWorkOrder {
  id: string;
  createdAt: string;
  customerName: string;
  plate: string;
  vehicleBrand: string;
  workerName: string;
  status: string;
  serviceDesc: string;
  totalEstimated: number;
}

export interface RemoteSettlement {
  id: string;
  date: string;
  workerName: string;
  grossLabor: number;
  commissionPct: number;
  technicianPayout: number;
  companyRetention: number;
}

export interface RemoteScaleTicket {
  id: string;
  date: string;
  plate: string;
  driverName: string;
  carrierName: string;
  cargoDesc: string;
  grossKg: number;
  tareKg: number;
  netKg: number;
  status: string;
}

export interface RemoteAppointment {
  id: string;
  code: string;
  resourceName: string;
  resourceSpecialty: string;
  customerName: string;
  customerNit: string;
  dateTime: string;
  serviceName: string;
  status: string;
}

export interface RemoteTicketingEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  eventDate: string;
  zone: string;
  basePrice: number;
  capacity: number;
  soldCount: number;
}

export interface RemoteTicket {
  id: string;
  code: string;
  eventName: string;
  zone: string;
  customerName: string;
  qty: number;
  unitPrice: number;
  total: number;
  paymentMethod: string;
  createdAt: string;
}

export interface RemoteEmployee {
  id: string;
  code: string;
  name: string;
  docNumber: string;
  position: string;
  baseSalary: number;
  active: boolean;
}

export interface RemotePayroll {
  id: string;
  code: string;
  employeeName: string;
  employeeDoc: string;
  employeePosition: string;
  period: string;
  baseSalary: number;
  bonuses: number;
  deductions: number;
  netPay: number;
  createdAt: string;
}

export interface RemoteVoucher {
  id: string;
  code: string;
  debitAccountCode: string;
  debitAccountName: string;
  creditAccountCode: string;
  creditAccountName: string;
  thirdPartyName: string;
  thirdPartyNit: string;
  concept: string;
  amount: number;
  createdAt: string;
}

export interface RemoteAccountBalance {
  accountId: string;
  code: string;
  name: string;
  category: string;
  totalDebits: number;
  totalCredits: number;
  netBalance: number;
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

