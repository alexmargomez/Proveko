import type {
  AdjustmentNoteRecord,
  AdjustmentNoteSubmitPayload,
  ComandaMenuOption,
  ComandaOrderOption,
  ContractOption,
  CustomerOption,
  DianTransmissionRecord,
  FacturacionLookups,
  InvoiceRecord,
  InvoiceStudioSubmitPayload,
  PosStateSnapshot,
  ProductOption,
  QuoteRecord,
  SalesSummary,
  TariffOption,
  VehicleOption,
  WarehouseOption,
  WorkOrderOption,
  WorkerOption,
} from '../domain/models';

export interface PosStateResponseDTO {
  ok?: boolean;
  nextInvoiceNumber?: string;
  nextQuoteNumber?: string;
  nextCreditNoteNumber?: string;
  nextDebitNoteNumber?: string;
  invoices?: InvoiceRecord[];
  quotes?: QuoteRecord[];
  adjustmentNotes?: AdjustmentNoteRecord[];
  dianTransmissions?: DianTransmissionRecord[];
  summary?: SalesSummary;
}

export interface LookupsResponseDTO {
  ok?: boolean;
  customers?: CustomerOption[];
  contracts?: ContractOption[];
  tariffs?: TariffOption[];
  products?: ProductOption[];
  warehouses?: WarehouseOption[];
  vehicles?: VehicleOption[];
  workOrders?: WorkOrderOption[];
  workers?: WorkerOption[];
  diningTables?: ComandaOrderOption[];
  comandaMenu?: ComandaMenuOption[];
}

export function mapPosStateResponse(raw: PosStateResponseDTO | null | undefined): PosStateSnapshot {
  return {
    nextInvoiceNumber: raw?.nextInvoiceNumber || 'FEVP-9013',
    nextQuoteNumber: raw?.nextQuoteNumber || 'COT-3012',
    nextCreditNoteNumber: raw?.nextCreditNoteNumber || 'NC-1002',
    nextDebitNoteNumber: raw?.nextDebitNoteNumber || 'ND-2001',
    invoices: Array.isArray(raw?.invoices) ? raw.invoices : [],
    quotes: Array.isArray(raw?.quotes) ? raw.quotes : [],
    adjustmentNotes: Array.isArray(raw?.adjustmentNotes) ? raw.adjustmentNotes : [],
    dianTransmissions: Array.isArray(raw?.dianTransmissions) ? raw.dianTransmissions : [],
    summary: raw?.summary,
  };
}

export function mapLookupsResponse(raw: LookupsResponseDTO | null | undefined): FacturacionLookups {
  return {
    customers: Array.isArray(raw?.customers) ? raw.customers : [],
    contracts: Array.isArray(raw?.contracts) ? raw.contracts : [],
    tariffs: Array.isArray(raw?.tariffs) ? raw.tariffs : [],
    products: Array.isArray(raw?.products) ? raw.products : [],
    warehouses: Array.isArray(raw?.warehouses) ? raw.warehouses : [],
    vehicles: Array.isArray(raw?.vehicles) ? raw.vehicles : [],
    workOrders: Array.isArray(raw?.workOrders) ? raw.workOrders : [],
    workers: Array.isArray(raw?.workers) ? raw.workers : [],
    comandaOrders: Array.isArray(raw?.diningTables) ? raw.diningTables : [],
    comandaMenu: Array.isArray(raw?.comandaMenu) ? raw.comandaMenu : [],
  };
}

export function mapInvoiceSubmitToDTO(
  payload: InvoiceStudioSubmitPayload
): Record<string, unknown> {
  return {
    saveMode: payload.saveMode,
    invoiceType: payload.invoiceType,
    dueDate: payload.dueDate,
    purchaseOrderRef: payload.purchaseOrderRef,
    customerId: payload.customerId,
    customerName: payload.customerName,
    customerNit: payload.customerNit,
    customerPhone: payload.customerPhone,
    customerAddress: payload.customerAddress,
    contractId: payload.contractId,
    discountPct: payload.discountPct,
    vehicleId: payload.vehicleId,
    plate: payload.plate,
    mechanicId: payload.mechanicId,
    mechanicName: payload.mechanicName,
    linkedWorkOrderId: payload.linkedWorkOrderId,
    linkedRoomId: payload.linkedRoomId,
    linkedTableId: payload.linkedTableId,
    workshopMeta: payload.workshopMeta,
    items: payload.items,
    paymentMethod: payload.paymentMethod,
    amountPaid: payload.amountPaid,
    notes: payload.notes,
    renderPrint: payload.renderPrint,
  };
}

export function mapNoteSubmitToDTO(
  payload: AdjustmentNoteSubmitPayload
): Record<string, unknown> {
  return {
    saveMode: payload.saveMode,
    noteKind: payload.noteKind,
    invoiceId: payload.invoiceId,
    customerName: payload.customerName,
    customerNit: payload.customerNit,
    reasonCode: payload.reasonCode,
    reasonDescription: payload.reasonDescription,
    restockInventory: payload.restockInventory,
    items: payload.items,
  };
}
