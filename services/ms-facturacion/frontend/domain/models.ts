import type {
  AdjustmentNoteRecord,
  DianTransmissionRecord,
  InvoiceItemRecord,
  InvoiceRecord,
  InvoiceTypeKey,
  SaveModeKey,
} from './dianAndNotesModels';
import type { FacturacionLookups } from './lookupModels';

export * from './lookupModels';
export * from './dianAndNotesModels';

export const VALID_FACTURACION_MODULES = [
  'pos_mostrador',
  'notas_ajuste',
  'cotizaciones',
  'facturas_taller',
  'facturacion_dian',
] as const;

export type FacturacionModuleKey = (typeof VALID_FACTURACION_MODULES)[number];

export interface ProcessStepSpec {
  step: number | string;
  label: string;
  sublabel?: string;
  status: 'done' | 'active' | 'error' | 'pending';
  tooltip?: string;
}

export interface QuoteRecord {
  id: string;
  createdAt: string;
  customerId: string;
  customerName: string;
  customerNit: string;
  validUntil: string;
  items: InvoiceItemRecord[];
  subtotal: number;
  taxTotal: number;
  total: number;
  status: string;
  notes: string;
}

export interface CreateQuoteInput {
  customerId: string;
  customerName: string;
  customerNit: string;
  validUntil: string;
  notes: string;
  items: InvoiceItemRecord[];
}

export interface SalesSummary {
  invoiceCount: number;
  quoteCount: number;
  totalSales: number;
  totalDiscount: number;
  totalTax: number;
  totalCollected: number;
  totalPendingReceivables: number;
  cashSales: number;
  digitalSales: number;
  dianAcceptedCount: number;
  workshopInvoiceCount: number;
}

export interface PosStateSnapshot {
  nextInvoiceNumber: string;
  nextQuoteNumber: string;
  nextCreditNoteNumber: string;
  nextDebitNoteNumber: string;
  invoices: InvoiceRecord[];
  quotes: QuoteRecord[];
  adjustmentNotes: AdjustmentNoteRecord[];
  dianTransmissions: DianTransmissionRecord[];
  summary?: SalesSummary;
}

export interface FacturacionWorkspaceData {
  posState: PosStateSnapshot | null;
  lookups: FacturacionLookups;
}

export interface InvoiceStudioInitialDraft {
  editingInvoice?: InvoiceRecord | null;
  invoiceType?: InvoiceTypeKey;
  customerId?: string;
  customerName?: string;
  customerNit?: string;
  vehicleId?: string;
  plate?: string;
  currentKm?: string;
  nextOilKm?: string;
  mechanicId?: string;
  workOrderId?: string;
  linkedRoomId?: string;
  linkedTableId?: string;
  dueDate?: string;
  purchaseOrderRef?: string;
  items?: InvoiceItemRecord[];
  notes?: string;
}

export interface InvoiceStudioSubmitPayload {
  editingInvoiceId?: string;
  saveMode: SaveModeKey;
  renderPrint: boolean;
  invoiceType: InvoiceTypeKey;
  dueDate: string;
  purchaseOrderRef: string;
  customerId: string;
  customerName: string;
  customerNit: string;
  customerPhone: string;
  customerAddress: string;
  contractId: string;
  discountPct: number;
  vehicleId: string;
  plate: string;
  mechanicId: string;
  mechanicName: string;
  linkedWorkOrderId: string;
  linkedRoomId: string;
  linkedTableId: string;
  workshopMeta: {
    vehicleBrand: string;
    currentKm: string;
    nextOilKm: string;
    workOrderId: string;
  };
  items: InvoiceItemRecord[];
  paymentMethod: string;
  amountPaid: number;
  notes: string;
}

export interface InvoiceMutationResult {
  invoice: InvoiceRecord;
  printHtml?: string;
}

export interface InvoiceTotalsPreview {
  rawSubtotal: number;
  effectivePct: number;
  discountAmount: number;
  taxAmount: number;
  grandTotal: number;
  paidAmount: number;
  pendingBalance: number;
}

export interface NoteTotalsPreview {
  subtotal: number;
  taxTotal: number;
  grandTotal: number;
}
