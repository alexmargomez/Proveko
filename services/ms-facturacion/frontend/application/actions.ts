import type {
  AdjustmentNoteRecord,
  AdjustmentNoteSubmitPayload,
  CreateQuoteInput,
  CustomerOption,
  DianRespondInput,
  DianSendInput,
  DianTransmissionRecord,
  FacturacionLookups,
  FacturacionWorkspaceData,
  InvoiceMutationResult,
  InvoiceRecord,
  InvoiceStudioSubmitPayload,
  QuickCustomerInput,
  QuickVehicleInput,
  VehicleOption,
} from '../domain/models';
import type { FacturacionRepository } from '../domain/ports';

const EMPTY_LOOKUPS: FacturacionLookups = {
  customers: [],
  contracts: [],
  tariffs: [],
  products: [],
  warehouses: [],
  vehicles: [],
  workOrders: [],
  workers: [],
  comandaOrders: [],
  comandaMenu: [],
};

export async function loadFacturacionWorkspace(
  repo: FacturacionRepository
): Promise<FacturacionWorkspaceData> {
  const [posRes, lookupsRes] = await Promise.allSettled([
    repo.fetchPosState(),
    repo.fetchLookups(),
  ]);

  return {
    posState: posRes.status === 'fulfilled' ? posRes.value : null,
    lookups: lookupsRes.status === 'fulfilled' ? lookupsRes.value : EMPTY_LOOKUPS,
  };
}

export async function submitInvoiceAction(
  repo: FacturacionRepository,
  payload: InvoiceStudioSubmitPayload
): Promise<InvoiceMutationResult> {
  return repo.saveInvoice(payload);
}

export async function confirmDraftInvoiceAction(
  repo: FacturacionRepository,
  invoiceId: string
): Promise<InvoiceRecord> {
  return repo.confirmDraftInvoice(invoiceId);
}

export async function sendDocumentToDianAction(
  repo: FacturacionRepository,
  input: DianSendInput
): Promise<DianTransmissionRecord> {
  return repo.sendToDian(input);
}

export async function respondDianValidationAction(
  repo: FacturacionRepository,
  input: DianRespondInput
): Promise<void> {
  return repo.respondDian(input);
}

export async function submitAdjustmentNoteAction(
  repo: FacturacionRepository,
  payload: AdjustmentNoteSubmitPayload
): Promise<AdjustmentNoteRecord> {
  return repo.saveAdjustmentNote(payload);
}

export async function confirmAdjustmentNoteAction(
  repo: FacturacionRepository,
  noteId: string
): Promise<AdjustmentNoteRecord> {
  return repo.confirmAdjustmentNote(noteId);
}

export async function createCommercialQuoteAction(
  repo: FacturacionRepository,
  input: CreateQuoteInput
): Promise<void> {
  return repo.createQuote(input);
}

export async function createQuickCustomerAction(
  repo: FacturacionRepository,
  input: QuickCustomerInput
): Promise<CustomerOption | null> {
  return repo.createQuickCustomer(input);
}

export async function createQuickVehicleAction(
  repo: FacturacionRepository,
  input: QuickVehicleInput
): Promise<VehicleOption | null> {
  return repo.createQuickVehicle(input);
}
