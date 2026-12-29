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
