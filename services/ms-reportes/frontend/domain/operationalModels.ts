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
