export type InvoiceTypeKey =
  | 'MOSTRADOR'
  | 'TALLER'
  | 'HOTELERIA'
  | 'COMANDA'
  | 'CORPORATIVA_CXC';

export type DianStageKey = 'SIN_ENVIAR' | 'ENVIADA' | 'ACEPTADA' | 'RECHAZADA';

export type DocumentKindKey = 'INVOICE' | 'CREDIT_NOTE' | 'DEBIT_NOTE';

export type SaveModeKey = 'DRAFT' | 'CONFIRM';

export type NoteKindKey = 'CREDIT' | 'DEBIT';

export interface InvoiceItemRecord {
  productId: string;
  code: string;
  description: string;
  itemType: 'PRODUCTO' | 'SERVICIO';
  quantity: number;
  unitPrice: number;
  taxPct: number;
  subtotal: number;
  workerId?: string;
  workerName?: string;
}

export interface WorkshopMetadataRecord {
  vehicleBrand?: string;
  currentKm?: string;
  nextOilKm?: string;
  workOrderId?: string;
}

export interface InvoiceRecord {
  id: string;
  number?: string;
  invoiceType?: InvoiceTypeKey | string;
  docStatus?: 'BORRADOR' | 'CONFIRMADA' | 'ANULADA_NC' | string;
  issueDate: string;
  date?: string;
  dueDate?: string;
  purchaseOrderRef?: string;
  customerId: string;
  customerName: string;
  customerNit: string;
  customerPhone?: string;
  customerAddress?: string;
  contractId?: string;
  discountPct: number;
  vehicleId?: string;
  plate?: string;
  mechanicId?: string;
  mechanicName?: string;
  workshopMeta?: WorkshopMetadataRecord;
  linkedRoomId?: string;
  linkedTableId?: string;
  layoutVariant?: string;
  cufe?: string;
  dianStatus?: string;
  dianStage?: DianStageKey | string;
  trackId?: string;
  dianSentAt?: string;
  dianRespondedAt?: string;
  rejectionCode?: string;
  rejectionMessage?: string;
  dianAttempts?: number;
  editable?: boolean;
  items: InvoiceItemRecord[];
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
  creditedTotal?: number;
  debitedTotal?: number;
  paymentMethod: string;
  amountPaid: number;
  pendingBalance: number;
  status: string;
  notes?: string;
  actor?: string;
}

export interface AdjustmentNoteRecord {
  id: string;
  number?: string;
  noteKind: NoteKindKey;
  invoiceId: string;
  referencedCufe?: string;
  customerId: string;
  customerName: string;
  customerNit: string;
  reasonCode: string;
  reasonDescription: string;
  restockInventory: boolean;
  docStatus: 'BORRADOR' | 'CONFIRMADA' | string;
  cude?: string;
  dianStage?: DianStageKey | string;
  dianStatus?: string;
  trackId?: string;
  dianSentAt?: string;
  dianRespondedAt?: string;
  rejectionCode?: string;
  rejectionMessage?: string;
  dianAttempts?: number;
  editable?: boolean;
  items: InvoiceItemRecord[];
  subtotal: number;
  taxTotal: number;
  total: number;
  issueDate: string;
  actor?: string;
}

export interface DianTransmissionRecord {
  documentKind: DocumentKindKey;
  documentId: string;
  dianStage: DianStageKey | string;
  cufeOrCude?: string;
  referencedCufe?: string;
  trackId?: string;
  environment?: string;
  sentAt?: string;
  respondedAt?: string;
  rejectionCode?: string;
  rejectionMessage?: string;
  attempts?: number;
}

export interface UnifiedFiscalDocument {
  key: string;
  documentKind: DocumentKindKey;
  id: string;
  issueDate: string;
  customerName: string;
  customerNit: string;
  subtotal: number;
  taxTotal: number;
  total: number;
  dianStage: DianStageKey;
  hashValue: string;
  hashType: 'CUFE' | 'CUDE';
  referencedId?: string;
  trackId?: string;
  rejectionCode?: string;
  rejectionMessage?: string;
  attempts: number;
  editable: boolean;
  items: InvoiceItemRecord[];
  rawInvoice?: InvoiceRecord;
  rawNote?: AdjustmentNoteRecord;
}

export interface AdjustmentNoteSubmitPayload {
  editingNoteId?: string;
  saveMode: SaveModeKey;
  noteKind: NoteKindKey;
  invoiceId: string;
  customerName: string;
  customerNit: string;
  reasonCode: string;
  reasonDescription: string;
  restockInventory: boolean;
  items: InvoiceItemRecord[];
}

export interface DianSendInput {
  documentKind: DocumentKindKey;
  documentId: string;
}

export interface DianRespondInput {
  documentKind: DocumentKindKey;
  documentId: string;
  outcome: 'ACCEPTED' | 'REJECTED';
  rejectionCode?: string;
  rejectionMessage?: string;
}
