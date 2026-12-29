import type {
  AdjustmentNoteRecord,
  AdjustmentNoteSubmitPayload,
  CreateQuoteInput,
  CustomerOption,
  DianRespondInput,
  DianSendInput,
  DianTransmissionRecord,
  FacturacionLookups,
  InvoiceMutationResult,
  InvoiceRecord,
  InvoiceStudioSubmitPayload,
  PosStateSnapshot,
  QuickCustomerInput,
  QuickVehicleInput,
  VehicleOption,
} from './models';

export interface FacturacionRepository {
  fetchPosState(): Promise<PosStateSnapshot>;
  fetchLookups(): Promise<FacturacionLookups>;
  saveInvoice(payload: InvoiceStudioSubmitPayload): Promise<InvoiceMutationResult>;
  confirmDraftInvoice(invoiceId: string): Promise<InvoiceRecord>;
  sendToDian(input: DianSendInput): Promise<DianTransmissionRecord>;
  respondDian(input: DianRespondInput): Promise<void>;
  saveAdjustmentNote(payload: AdjustmentNoteSubmitPayload): Promise<AdjustmentNoteRecord>;
  confirmAdjustmentNote(noteId: string): Promise<AdjustmentNoteRecord>;
  createQuote(input: CreateQuoteInput): Promise<void>;
  createQuickCustomer(input: QuickCustomerInput): Promise<CustomerOption | null>;
  createQuickVehicle(input: QuickVehicleInput): Promise<VehicleOption | null>;
}
