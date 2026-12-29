import { useCallback, useEffect, useState } from 'react';
import { useLicensing, useNavigation, useToast } from '@platform/ui-sdk';
import type {
  AdjustmentNoteRecord,
  ComandaMenuOption,
  ComandaOrderOption,
  ContractOption,
  CustomerOption,
  InvoiceRecord,
  InvoiceStudioInitialDraft,
  InvoiceTypeKey,
  ProductOption,
  QuoteRecord,
  TariffOption,
  VehicleOption,
  WorkerOption,
} from '../../domain/models';
import type { FacturacionRepository } from '../../domain/ports';
import { normalizeIncomingPayloadToDraft } from '../../domain/rules';
import { loadFacturacionWorkspace } from '../../application/actions';
import { useFacturacionMutations } from './useFacturacionMutations';

export function useFacturacionWorkspace(repository: FacturacionRepository) {
  const { hasService, hasModule } = useLicensing();
  const {
    activeModuleKey,
    setActiveModuleKey,
    incomingPayload,
    clearIncomingPayload,
  } = useNavigation();
  const { toast } = useToast();

  const [nextInvoiceNumber, setNextInvoiceNumber] = useState('FEVP-9013');
  const [nextQuoteNumber, setNextQuoteNumber] = useState('COT-3012');
  const [nextCreditNoteNumber, setNextCreditNoteNumber] = useState('NC-1002');
  const [nextDebitNoteNumber, setNextDebitNoteNumber] = useState('ND-2001');
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [quotes, setQuotes] = useState<QuoteRecord[]>([]);
  const [adjustmentNotes, setAdjustmentNotes] = useState<AdjustmentNoteRecord[]>([]);

  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [contracts, setContracts] = useState<ContractOption[]>([]);
  const [tariffs, setTariffs] = useState<TariffOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [vehicles, setVehicles] = useState<VehicleOption[]>([]);
  const [workers, setWorkers] = useState<WorkerOption[]>([]);
  const [comandaOrders, setComandaOrders] = useState<ComandaOrderOption[]>([]);
  const [comandaMenu, setComandaMenu] = useState<ComandaMenuOption[]>([]);
  const [catalogReady, setCatalogReady] = useState(false);

  const [invoicePill, setInvoicePill] = useState('ALL');
  const [invoiceSearch, setInvoiceSearch] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);

  const [invoiceStudioOpen, setInvoiceStudioOpen] = useState(false);
  const [invoiceStudioDraft, setInvoiceStudioDraft] =
    useState<InvoiceStudioInitialDraft | null>(null);

  const [noteStudioOpen, setNoteStudioOpen] = useState(false);
  const [noteStudioPreselectedInvId, setNoteStudioPreselectedInvId] = useState<
    string | undefined
  >(undefined);
  const [editingNote, setEditingNote] = useState<AdjustmentNoteRecord | null>(null);

  const [showNewCustomerModal, setShowNewCustomerModal] = useState(false);
  const [showNewVehicleModal, setShowNewVehicleModal] = useState(false);
  const [lastCreatedCustomerId, setLastCreatedCustomerId] = useState('');

  const hasInventario = hasService('ms-inventario');
  const hasComandas = hasService('ms-comandas');
  const hasTallerBilling = hasService('ms-taller') && hasModule('facturas_taller');

  const loadAll = useCallback(async () => {
    const data = await loadFacturacionWorkspace(repository);
    if (data.posState) {
      setNextInvoiceNumber(data.posState.nextInvoiceNumber);
      setNextQuoteNumber(data.posState.nextQuoteNumber);
      setNextCreditNoteNumber(data.posState.nextCreditNoteNumber);
      setNextDebitNoteNumber(data.posState.nextDebitNoteNumber);
      setInvoices(data.posState.invoices);
      setQuotes(data.posState.quotes);
      setAdjustmentNotes(data.posState.adjustmentNotes);
    }
    setCustomers(data.lookups.customers);
    setContracts(data.lookups.contracts);
    setTariffs(data.lookups.tariffs);
    setProducts(data.lookups.products);
    setVehicles(data.lookups.vehicles);
    setWorkers(data.lookups.workers);
    setComandaOrders(data.lookups.comandaOrders);
    setComandaMenu(data.lookups.comandaMenu);
    setCatalogReady(true);
  }, [repository]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!incomingPayload) return;
    if (
      typeof incomingPayload.search === 'string' &&
      incomingPayload.search.trim() !== '' &&
      !incomingPayload.items &&
      !incomingPayload.linkedTableId &&
      !incomingPayload.linkedRoomId &&
      !incomingPayload.linkedWorkOrderId
    ) {
      const term = incomingPayload.search.trim();
      setInvoicePill('ALL');
      setInvoiceSearch(term);
      setActiveModuleKey('pos_mostrador');
      const matched = invoices.find((iv) => iv.id.toUpperCase() === term.toUpperCase());
      if (matched) setSelectedInvoice(matched);
      clearIncomingPayload();
      return;
    }
    if ((hasInventario || hasComandas) && !catalogReady) return;

    const draft = normalizeIncomingPayloadToDraft(
      incomingPayload,
      products,
      hasTallerBilling
    );
    setInvoiceStudioDraft(draft);
    setActiveModuleKey('pos_mostrador');
    setInvoiceStudioOpen(true);
    clearIncomingPayload();
    toast('Conceptos cargados en el Estudio de Facturación');
  }, [
    incomingPayload,
    invoices,
    catalogReady,
    hasInventario,
    hasComandas,
    hasTallerBilling,
    clearIncomingPayload,
    products,
    setActiveModuleKey,
    toast,
  ]);

  const closeInvoiceStudio = useCallback(() => setInvoiceStudioOpen(false), []);
  const closeNoteStudio = useCallback(() => setNoteStudioOpen(false), []);
  const closeNewCustomerModal = useCallback(() => setShowNewCustomerModal(false), []);
  const closeNewVehicleModal = useCallback(() => setShowNewVehicleModal(false), []);

  const mutations = useFacturacionMutations({
    repository,
    customers,
    loadAll,
    closeInvoiceStudio,
    closeNoteStudio,
    closeNewCustomerModal,
    closeNewVehicleModal,
    onCustomerCreated: setLastCreatedCustomerId,
  });

  const openCreateInvoiceStudio = useCallback((presetType: InvoiceTypeKey = 'MOSTRADOR') => {
    setInvoiceStudioDraft({ editingInvoice: null, invoiceType: presetType, items: [] });
    setInvoiceStudioOpen(true);
  }, []);

  const openEditInvoiceStudio = useCallback((inv: InvoiceRecord) => {
    setInvoiceStudioDraft({ editingInvoice: inv });
    setInvoiceStudioOpen(true);
  }, []);

  const openNoteStudioForInvoice = useCallback((invoiceId?: string) => {
    setEditingNote(null);
    setNoteStudioPreselectedInvId(invoiceId);
    setNoteStudioOpen(true);
  }, []);

  const openEditNoteStudio = useCallback((note: AdjustmentNoteRecord) => {
    setEditingNote(note);
    setNoteStudioPreselectedInvId(note.invoiceId);
    setNoteStudioOpen(true);
  }, []);

  const convertQuoteToInvoice = useCallback(
    (q: QuoteRecord) => {
      setInvoiceStudioDraft({
        editingInvoice: null,
        invoiceType: 'MOSTRADOR',
        customerId: q.customerId,
        customerName: q.customerName,
        customerNit: q.customerNit,
        items: (q.items || []).map((it) => ({ ...it })),
        notes: `Facturada según cotización ${q.id}`,
      });
      setActiveModuleKey('pos_mostrador');
      setInvoiceStudioOpen(true);
      toast(`Cotización ${q.id} cargada en el Estudio de Facturación`);
    },
    [setActiveModuleKey, toast]
  );

  return {
    activeModuleKey,
    nextInvoiceNumber,
    nextQuoteNumber,
    nextCreditNoteNumber,
    nextDebitNoteNumber,
    invoices,
    quotes,
    adjustmentNotes,
    customers,
    contracts,
    tariffs,
    products,
    vehicles,
    workers,
    comandaOrders,
    comandaMenu,
    invoicePill,
    setInvoicePill,
    invoiceSearch,
    setInvoiceSearch,
    selectedInvoice,
    setSelectedInvoice,
    invoiceStudioOpen,
    setInvoiceStudioOpen,
    invoiceStudioDraft,
    noteStudioOpen,
    setNoteStudioOpen,
    noteStudioPreselectedInvId,
    editingNote,
    showNewCustomerModal,
    setShowNewCustomerModal,
    showNewVehicleModal,
    setShowNewVehicleModal,
    lastCreatedCustomerId,
    openCreateInvoiceStudio,
    openEditInvoiceStudio,
    openNoteStudioForInvoice,
    openEditNoteStudio,
    convertQuoteToInvoice,
    ...mutations,
  };
}
