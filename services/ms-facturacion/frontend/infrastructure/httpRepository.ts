import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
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
} from '../domain/models';
import type { FacturacionRepository } from '../domain/ports';
import {
  mapInvoiceSubmitToDTO,
  mapLookupsResponse,
  mapNoteSubmitToDTO,
  mapPosStateResponse,
  type LookupsResponseDTO,
  type PosStateResponseDTO,
} from './mappers';

export function createHttpFacturacionRepository(
  baseTransport: HttpTransport
): FacturacionRepository {
  const scoped = createScopedTransport(baseTransport, '/api/v1/facturacion');

  return {
    async fetchPosState(): Promise<PosStateSnapshot> {
      const raw = await scoped.apiGet<PosStateResponseDTO>('/pos-state');
      return mapPosStateResponse(raw);
    },

    async fetchLookups(): Promise<FacturacionLookups> {
      const raw = await scoped.apiGet<LookupsResponseDTO>('/lookups');
      return mapLookupsResponse(raw);
    },

    async saveInvoice(payload: InvoiceStudioSubmitPayload): Promise<InvoiceMutationResult> {
      const body = mapInvoiceSubmitToDTO(payload);
      const res = payload.editingInvoiceId
        ? await scoped.apiPut<{ ok: boolean; invoice: InvoiceRecord; printHtml?: string }>(
            `/invoices/${payload.editingInvoiceId}`,
            body
          )
        : await scoped.apiPost<{ ok: boolean; invoice: InvoiceRecord; printHtml?: string }>(
            '/invoices',
            body
          );
      return { invoice: res.invoice, printHtml: res.printHtml };
    },

    async confirmDraftInvoice(invoiceId: string): Promise<InvoiceRecord> {
      const res = await scoped.apiPost<{ ok: boolean; invoice: InvoiceRecord }>(
        `/invoices/${invoiceId}/confirm`,
        { renderPrint: false }
      );
      return res.invoice;
    },

    async sendToDian(input: DianSendInput): Promise<DianTransmissionRecord> {
      const res = await scoped.apiPost<{
        ok: boolean;
        transmission: DianTransmissionRecord;
      }>('/dian/send', input);
      return res.transmission;
    },

    async respondDian(input: DianRespondInput): Promise<void> {
      await scoped.apiPost('/dian/respond', input);
    },

    async saveAdjustmentNote(
      payload: AdjustmentNoteSubmitPayload
    ): Promise<AdjustmentNoteRecord> {
      const body = mapNoteSubmitToDTO(payload);
      const res = payload.editingNoteId
        ? await scoped.apiPut<{ ok: boolean; adjustmentNote: AdjustmentNoteRecord }>(
            `/notes/${payload.editingNoteId}`,
            body
          )
        : await scoped.apiPost<{ ok: boolean; adjustmentNote: AdjustmentNoteRecord }>(
            '/notes',
            body
          );
      return res.adjustmentNote;
    },

    async confirmAdjustmentNote(noteId: string): Promise<AdjustmentNoteRecord> {
      const res = await scoped.apiPost<{ ok: boolean; adjustmentNote: AdjustmentNoteRecord }>(
        `/notes/${noteId}/confirm`,
        {}
      );
      return res.adjustmentNote;
    },

    async createQuote(input: CreateQuoteInput): Promise<void> {
      await scoped.apiPost('/quotes', input);
    },

    async createQuickCustomer(input: QuickCustomerInput): Promise<CustomerOption | null> {
      const res = await scoped.apiPost<{ ok: boolean; customer?: CustomerOption }>(
        '/quick-customers',
        input
      );
      return res.customer ?? null;
    },

    async createQuickVehicle(input: QuickVehicleInput): Promise<VehicleOption | null> {
      const res = await scoped.apiPost<{ ok: boolean; vehicle?: VehicleOption }>(
        '/quick-vehicles',
        input
      );
      return res.vehicle ?? null;
    },
  };
}
