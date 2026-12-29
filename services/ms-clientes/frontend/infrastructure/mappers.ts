import type {
  AbonoRecord,
  ClientesSnapshot,
  Contract,
  Customer,
  Receivable,
  Tariff,
} from '../domain/models';

export interface ClientesAllDto {
  readonly ok?: boolean;
  readonly nextCustomerCode?: string;
  readonly nextContractCode?: string;
  readonly nextTariffCode?: string;
  readonly customers?: Customer[];
  readonly contracts?: Contract[];
  readonly tariffs?: Tariff[];
  readonly pendingInvoices?: Receivable[];
}

export interface CreatedCustomerDto {
  readonly ok: boolean;
  readonly customer: Customer;
}

export interface CreatedTariffDto {
  readonly ok: boolean;
  readonly tariff: Tariff;
}

export interface CreatedContractDto {
  readonly ok: boolean;
  readonly contract: Contract;
}

export function mapAbonoDto(raw: AbonoRecord): AbonoRecord {
  return {
    id: raw.id || '',
    date: raw.date || '',
    amount: Number(raw.amount || 0),
    method: raw.method || '',
    note: raw.note || '',
  };
}

export function mapReceivableDto(raw: Receivable): Receivable {
  return {
    invoiceId: raw.invoiceId || '',
    invoiceNumber: raw.invoiceNumber || '',
    issueDate: raw.issueDate || '',
    customerId: raw.customerId || '',
    customerName: raw.customerName || '',
    customerNit: raw.customerNit || '',
    invoiceTotal: Number(raw.invoiceTotal || 0),
    pendingBalance: Number(raw.pendingBalance || 0),
    abonos: Array.isArray(raw.abonos) ? raw.abonos.map(mapAbonoDto) : [],
  };
}

export function mapClientesSnapshot(dto: ClientesAllDto): ClientesSnapshot {
  return {
    ok: true,
    nextCustomerCode: dto.nextCustomerCode || 'CLI-104',
    nextContractCode: dto.nextContractCode || 'CNV-203',
    nextTariffCode: dto.nextTariffCode || 'TRF-104',
    customers: Array.isArray(dto.customers) ? dto.customers : [],
    contracts: Array.isArray(dto.contracts) ? dto.contracts : [],
    tariffs: Array.isArray(dto.tariffs) ? dto.tariffs : [],
    pendingInvoices: Array.isArray(dto.pendingInvoices)
      ? dto.pendingInvoices.map(mapReceivableDto)
      : [],
  };
}
