import type {
  ContractOption,
  CustomerOption,
  InvoiceItemRecord,
  InvoiceRecord,
  InvoiceStudioInitialDraft,
  InvoiceStudioSubmitPayload,
  InvoiceTotalsPreview,
  InvoiceTypeKey,
  SaveModeKey,
  TariffOption,
  VehicleOption,
  WorkerOption,
} from './models';
import { defaultDueDate30Days } from './invoiceCalcRules';

export interface StudioFormSnapshot {
  invoiceType: InvoiceTypeKey;
  customerId: string;
  customerName: string;
  customerNit: string;
  contractId: string;
  discountPct: string;
  paymentMethod: string;
  isCreditMode: boolean;
  amountPaidInput: string;
  dueDate: string;
  purchaseOrderRef: string;
  notes: string;
  cart: InvoiceItemRecord[];
  vehicleId: string;
  plateOverride: string;
  currentKm: string;
  nextOilKm: string;
  mechanicId: string;
  workOrderId: string;
  linkedRoomId: string;
  linkedTableId: string;
}

export function createEmptyStudioSnapshot(): StudioFormSnapshot {
  return {
    invoiceType: 'MOSTRADOR',
    customerId: '',
    customerName: '',
    customerNit: '',
    contractId: '',
    discountPct: '0',
    paymentMethod: 'Efectivo',
    isCreditMode: false,
    amountPaidInput: '0',
    dueDate: defaultDueDate30Days(),
    purchaseOrderRef: '',
    notes: '',
    cart: [],
    vehicleId: '',
    plateOverride: '',
    currentKm: '',
    nextOilKm: '',
    mechanicId: '',
    workOrderId: '',
    linkedRoomId: '',
    linkedTableId: '',
  };
}

export function resolveInitialStudioSnapshot(params: {
  editingInv: InvoiceRecord | null;
  initialState: InvoiceStudioInitialDraft | null;
  customers: CustomerOption[];
  contracts: ContractOption[];
  tariffs: TariffOption[];
  canDiscount: boolean;
  hasTallerModule: boolean;
  hasComandas: boolean;
  canCredit: boolean;
}): StudioFormSnapshot {
  const {
    editingInv,
    initialState,
    customers,
    contracts,
    tariffs,
    canDiscount,
    hasTallerModule,
    hasComandas,
    canCredit,
  } = params;

  if (editingInv) {
    const rawType = (editingInv.invoiceType || '').toUpperCase();
    const inferredType: InvoiceTypeKey =
      hasTallerModule && (rawType === 'TALLER' || editingInv.plate || editingInv.vehicleId)
        ? 'TALLER'
        : rawType === 'COMANDA' || editingInv.linkedTableId
        ? 'COMANDA'
        : rawType === 'CORPORATIVA_CXC' || editingInv.contractId || editingInv.purchaseOrderRef
        ? 'CORPORATIVA_CXC'
        : 'MOSTRADOR';

    return {
      invoiceType: inferredType,
      customerId: editingInv.customerId || '',
      customerName: editingInv.customerName || '',
      customerNit: editingInv.customerNit || '',
      contractId: editingInv.contractId || '',
      discountPct: String(editingInv.discountPct || 0),
      paymentMethod:
        editingInv.pendingBalance > 0 ? 'Efectivo' : editingInv.paymentMethod || 'Efectivo',
      isCreditMode: editingInv.pendingBalance > 0 || inferredType === 'CORPORATIVA_CXC',
      amountPaidInput: String(editingInv.amountPaid ?? 0),
      dueDate: editingInv.dueDate || defaultDueDate30Days(),
      purchaseOrderRef: editingInv.purchaseOrderRef || '',
      notes: editingInv.notes || '',
      cart: (editingInv.items || []).map((it) => ({ ...it })),
      vehicleId: editingInv.vehicleId || '',
      plateOverride: editingInv.plate || '',
      currentKm: editingInv.workshopMeta?.currentKm || '',
      nextOilKm: editingInv.workshopMeta?.nextOilKm || '',
      mechanicId: editingInv.mechanicId || '',
      workOrderId: editingInv.workshopMeta?.workOrderId || '',
      linkedRoomId: editingInv.linkedRoomId || '',
      linkedTableId: editingInv.linkedTableId || '',
    };
  }

  const rawInitType = initialState?.invoiceType || 'MOSTRADOR';
  const initType: InvoiceTypeKey =
    rawInitType === 'TALLER' && !hasTallerModule
      ? 'MOSTRADOR'
      : rawInitType === 'COMANDA' && !hasComandas
      ? 'MOSTRADOR'
      : rawInitType === 'CORPORATIVA_CXC' && !canCredit
      ? 'MOSTRADOR'
      : rawInitType;

  const initCustId = initialState?.customerId || '';
  const foundCust = customers.find((c) => c.id === initCustId);
  let resolvedDiscount = '0';
  if (foundCust && canDiscount) {
    const cnt = contracts.find((ct) => ct.id === foundCust.contractId);
    const trf = tariffs.find((t) => t.id === (cnt?.tariffId || foundCust.tariffId));
    resolvedDiscount = trf ? String(trf.discountPct) : '0';
  }

  return {
    invoiceType: initType,
    customerId: initCustId,
    customerName: foundCust?.name || initialState?.customerName || 'Consumidor Final Mostrador',
    customerNit: foundCust?.nit || initialState?.customerNit || '222222222222',
    contractId: foundCust?.contractId || '',
    discountPct: resolvedDiscount,
    paymentMethod: 'Efectivo',
    isCreditMode: initType === 'CORPORATIVA_CXC',
    amountPaidInput: '0',
    dueDate: initialState?.dueDate || defaultDueDate30Days(),
    purchaseOrderRef: initialState?.purchaseOrderRef || '',
    notes: initialState?.notes || '',
    cart: (initialState?.items || []).map((it) => ({ ...it })),
    vehicleId: initialState?.vehicleId || '',
    plateOverride: initialState?.plate || '',
    currentKm: initialState?.currentKm || '',
    nextOilKm: initialState?.nextOilKm || '',
    mechanicId: initialState?.mechanicId || '',
    workOrderId: initialState?.workOrderId || '',
    linkedRoomId: initialState?.linkedRoomId || '',
    linkedTableId: initialState?.linkedTableId || '',
  };
}

export function buildInvoiceSubmitPayload(params: {
  editingInv: InvoiceRecord | null;
  saveMode: SaveModeKey;
  renderPrint: boolean;
  snapshot: StudioFormSnapshot;
  effectiveCreditMode: boolean;
  hasTallerModule: boolean;
  totals: InvoiceTotalsPreview;
  selectedCustomer: CustomerOption | undefined;
  vehicles: VehicleOption[];
  workers: WorkerOption[];
}): InvoiceStudioSubmitPayload {
  const {
    editingInv,
    saveMode,
    renderPrint,
    snapshot,
    effectiveCreditMode,
    hasTallerModule,
    totals,
    selectedCustomer,
    vehicles,
    workers,
  } = params;

  const selectedVehicle = vehicles.find((v) => v.id === snapshot.vehicleId);
  const selectedWorker = workers.find((w) => w.id === snapshot.mechanicId);
  const isTaller = snapshot.invoiceType === 'TALLER' && hasTallerModule;
  const isCorp = snapshot.invoiceType === 'CORPORATIVA_CXC';

  return {
    editingInvoiceId: editingInv?.id,
    saveMode,
    renderPrint,
    invoiceType: isTaller
      ? 'TALLER'
      : snapshot.invoiceType === 'TALLER'
      ? 'MOSTRADOR'
      : snapshot.invoiceType,
    dueDate: isCorp || effectiveCreditMode ? snapshot.dueDate : '',
    purchaseOrderRef: isCorp ? snapshot.purchaseOrderRef.trim() : '',
    customerId: snapshot.customerId,
    customerName: snapshot.customerName.trim() || 'Consumidor Final Mostrador',
    customerNit: snapshot.customerNit.trim() || '222222222222',
    customerPhone: selectedCustomer?.phone || editingInv?.customerPhone || '',
    customerAddress: selectedCustomer
      ? `${selectedCustomer.address || ''} ${selectedCustomer.city || ''}`.trim()
      : editingInv?.customerAddress || '',
    contractId: isCorp ? snapshot.contractId : selectedCustomer?.contractId || '',
    discountPct: totals.effectivePct,
    vehicleId: isTaller ? snapshot.vehicleId : '',
    plate: isTaller ? selectedVehicle?.plate || snapshot.plateOverride || '' : '',
    mechanicId: isTaller ? snapshot.mechanicId : '',
    mechanicName: isTaller ? selectedWorker?.name || '' : '',
    linkedWorkOrderId: isTaller ? snapshot.workOrderId : '',
    linkedRoomId: snapshot.linkedRoomId,
    linkedTableId: snapshot.linkedTableId,
    workshopMeta: isTaller
      ? {
          vehicleBrand: selectedVehicle
            ? `${selectedVehicle.brand} ${selectedVehicle.modelYear || ''}`.trim()
            : editingInv?.workshopMeta?.vehicleBrand || '',
          currentKm: snapshot.currentKm,
          nextOilKm: snapshot.nextOilKm,
          workOrderId: snapshot.workOrderId,
        }
      : { vehicleBrand: '', currentKm: '', nextOilKm: '', workOrderId: '' },
    items: snapshot.cart,
    paymentMethod:
      effectiveCreditMode && totals.pendingBalance > 0
        ? 'Crédito / Cartera CxC'
        : snapshot.paymentMethod,
    amountPaid: totals.paidAmount,
    notes: snapshot.notes.trim(),
  };
}
