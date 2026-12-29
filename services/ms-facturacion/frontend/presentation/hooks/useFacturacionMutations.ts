import { useCallback } from 'react';
import {
  useAsyncAction,
  useLicensing,
  useNavigation,
  useToast,
} from '@platform/ui-sdk';
import type {
  AdjustmentNoteSubmitPayload,
  CreateQuoteInput,
  CustomerOption,
  DocumentKindKey,
  InvoiceStudioSubmitPayload,
  QuickCustomerInput,
  QuickVehicleInput,
} from '../../domain/models';
import type { FacturacionRepository } from '../../domain/ports';
import { buildInvoicePrintPayload } from '../../domain/rules';
import {
  confirmAdjustmentNoteAction,
  confirmDraftInvoiceAction,
  createCommercialQuoteAction,
  createQuickCustomerAction,
  createQuickVehicleAction,
  respondDianValidationAction,
  sendDocumentToDianAction,
  submitAdjustmentNoteAction,
  submitInvoiceAction,
} from '../../application/actions';

interface UseFacturacionMutationsParams {
  repository: FacturacionRepository;
  customers: CustomerOption[];
  loadAll: () => Promise<void>;
  closeInvoiceStudio: () => void;
  closeNoteStudio: () => void;
  closeNewCustomerModal: () => void;
  closeNewVehicleModal: () => void;
  onCustomerCreated: (id: string) => void;
}

export function useFacturacionMutations({
  repository,
  customers,
  loadAll,
  closeInvoiceStudio,
  closeNoteStudio,
  closeNewCustomerModal,
  closeNewVehicleModal,
  onCustomerCreated,
}: UseFacturacionMutationsParams) {
  const { hasPrintCapability } = useLicensing();
  const { openHtmlPrintWindow, requestPrintDocument } = useNavigation();
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();

  const handleInvoiceStudioSubmit = useCallback(
    (payload: InvoiceStudioSubmitPayload) => {
      void run(async () => {
        const res = await submitInvoiceAction(repository, payload);
        closeInvoiceStudio();
        await loadAll();
        if (payload.saveMode === 'DRAFT') {
          toast(`Borrador ${res.invoice.id} guardado (editable, sin descontar stock)`);
        } else if (payload.editingInvoiceId) {
          toast(`Factura ${res.invoice.id} actualizada exitosamente`);
        } else {
          toast(`Factura ${res.invoice.id} confirmada comercialmente`);
        }
        if (payload.renderPrint) {
          if (res.printHtml) {
            openHtmlPrintWindow(
              res.printHtml,
              `Factura ${res.invoice.id} — ${res.invoice.customerName}`
            );
          } else if (hasPrintCapability) {
            await requestPrintDocument(buildInvoicePrintPayload(res.invoice, customers));
          }
        }
      });
    },
    [
      run,
      repository,
      closeInvoiceStudio,
      loadAll,
      toast,
      openHtmlPrintWindow,
      hasPrintCapability,
      requestPrintDocument,
      customers,
    ]
  );

  const handleConfirmDraftInvoice = useCallback(
    (invoiceId: string) => {
      void run(async () => {
        const inv = await confirmDraftInvoiceAction(repository, invoiceId);
        await loadAll();
        toast(`Borrador promovido a factura oficial ${inv.id} — lista para Paso 1 DIAN`);
      });
    },
    [run, repository, loadAll, toast]
  );

  const handleSendToDian = useCallback(
    (documentKind: DocumentKindKey, documentId: string) => {
      void run(async () => {
        const tx = await sendDocumentToDianAction(repository, { documentKind, documentId });
        await loadAll();
        toast(
          `Paso 1 DIAN completado: ${documentId} transmitido (${tx.trackId || 'XML UBL 2.1'})`
        );
      });
    },
    [run, repository, loadAll, toast]
  );

  const handleRespondDian = useCallback(
    (
      documentKind: DocumentKindKey,
      documentId: string,
      outcome: 'ACCEPTED' | 'REJECTED',
      rejectionCode?: string,
      rejectionMessage?: string
    ) => {
      void run(async () => {
        await respondDianValidationAction(repository, {
          documentKind,
          documentId,
          outcome,
          rejectionCode,
          rejectionMessage,
        });
        await loadAll();
        toast(
          outcome === 'ACCEPTED'
            ? `Paso 2 DIAN: ${documentId} validado exitosamente con firma SHA-384`
            : `Documento ${documentId} marcado como rechazado DIAN — habilitado para corrección`
        );
      });
    },
    [run, repository, loadAll, toast]
  );

  const handleNoteStudioSubmit = useCallback(
    (payload: AdjustmentNoteSubmitPayload) => {
      void run(async () => {
        const note = await submitAdjustmentNoteAction(repository, payload);
        closeNoteStudio();
        await loadAll();
        toast(
          payload.saveMode === 'DRAFT'
            ? `Borrador de nota ${note.id} guardado`
            : `Nota ${note.id} confirmada sobre ${note.invoiceId}`
        );
      });
    },
    [run, repository, closeNoteStudio, loadAll, toast]
  );

  const handleConfirmNote = useCallback(
    (noteId: string) => {
      void run(async () => {
        const note = await confirmAdjustmentNoteAction(repository, noteId);
        await loadAll();
        toast(`Nota oficial ${note.id} confirmada exitosamente`);
      });
    },
    [run, repository, loadAll, toast]
  );

  const handleCreateQuote = useCallback(
    async (input: CreateQuoteInput): Promise<boolean> => {
      const done = await run(async () => {
        await createCommercialQuoteAction(repository, input);
        toast('Cotización comercial generada');
        await loadAll();
        return true;
      });
      return Boolean(done);
    },
    [run, repository, loadAll, toast]
  );

  const handleCreateQuickCustomer = useCallback(
    async (input: QuickCustomerInput): Promise<boolean> => {
      const done = await run(async () => {
        const created = await createQuickCustomerAction(repository, input);
        closeNewCustomerModal();
        await loadAll();
        if (created?.id) onCustomerCreated(created.id);
        toast(`Cliente ${created?.name || ''} registrado`);
        return true;
      });
      return Boolean(done);
    },
    [run, repository, closeNewCustomerModal, loadAll, onCustomerCreated, toast]
  );

  const handleCreateQuickVehicle = useCallback(
    async (input: QuickVehicleInput): Promise<boolean> => {
      const done = await run(async () => {
        const created = await createQuickVehicleAction(repository, input);
        closeNewVehicleModal();
        await loadAll();
        toast(`Placa ${created?.plate || ''} registrada`);
        return true;
      });
      return Boolean(done);
    },
    [run, repository, closeNewVehicleModal, loadAll, toast]
  );

  return {
    busy,
    handleInvoiceStudioSubmit,
    handleConfirmDraftInvoice,
    handleSendToDian,
    handleRespondDian,
    handleNoteStudioSubmit,
    handleConfirmNote,
    handleCreateQuote,
    handleCreateQuickCustomer,
    handleCreateQuickVehicle,
  };
}
