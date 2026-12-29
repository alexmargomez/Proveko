import type {
  ComandaMenuOption,
  ComandaOrderOption,
  InvoiceItemRecord,
  InvoiceRecord,
  InvoiceStudioInitialDraft,
  InvoiceTotalsPreview,
  InvoiceTypeKey,
  NoteTotalsPreview,
  ProductOption,
} from './models';

export function defaultDueDate30Days(): string {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
}

export function defaultValidUntilDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 15);
  return d.toISOString().slice(0, 10);
}

export function formatKmText(raw: unknown): string {
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return `${Math.round(raw).toLocaleString('es-CO')} km`;
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    return raw.trim();
  }
  return '';
}

export function extractInvoiceDateKey(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
    return clean.slice(0, 10);
  }
  const parsed = new Date(clean);
  if (!Number.isNaN(parsed.getTime())) {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
  }
  return '';
}

export function isWorkshopInvoice(inv: InvoiceRecord): boolean {
  return (
    Boolean(inv.plate || inv.vehicleId) ||
    (inv.invoiceType || '').toUpperCase() === 'TALLER'
  );
}

export function operationalRefForInvoice(inv: InvoiceRecord): string | null {
  if (inv.plate) return `Placa ${inv.plate}`;
  if (inv.linkedTableId) return `Comanda ${inv.linkedTableId.toUpperCase()}`;
  if (inv.linkedRoomId) return `Hab. ${inv.linkedRoomId}`;
  if (inv.purchaseOrderRef) return `OC ${inv.purchaseOrderRef}`;
  if (inv.contractId) return `Convenio ${inv.contractId}`;
  if ((inv.invoiceType || '').toUpperCase() === 'TALLER' && inv.vehicleId) {
    return 'Orden Automotriz';
  }
  return null;
}

export function computeInvoiceTotals(
  items: InvoiceItemRecord[],
  discountPctInput: string,
  canDiscount: boolean,
  effectiveCreditMode: boolean,
  amountPaidInput: string
): InvoiceTotalsPreview {
  const rawSubtotal = items.reduce((acc, it) => acc + it.quantity * it.unitPrice, 0);
  const effectivePct = canDiscount
    ? Math.min(100, Math.max(0, Number(discountPctInput || 0)))
    : 0;
  const discountAmount = Math.round((rawSubtotal * effectivePct) / 100);
  const discountRatio = rawSubtotal > 0 ? discountAmount / rawSubtotal : 0;
  const taxAmount = Math.round(
    items.reduce(
      (acc, it) =>
        acc + it.quantity * it.unitPrice * (1 - discountRatio) * (it.taxPct / 100),
      0
    )
  );
  const grandTotal = Math.round(rawSubtotal - discountAmount + taxAmount);
  const paidAmount = effectiveCreditMode
    ? Math.min(grandTotal, Math.max(0, Number(amountPaidInput || 0)))
    : grandTotal;
  const pendingBalance = Math.max(0, grandTotal - paidAmount);

  return {
    rawSubtotal,
    effectivePct,
    discountAmount,
    taxAmount,
    grandTotal,
    paidAmount,
    pendingBalance,
  };
}

export function computeNoteTotals(items: InvoiceItemRecord[]): NoteTotalsPreview {
  const subtotal = items.reduce((acc, it) => acc + it.quantity * it.unitPrice, 0);
  const taxTotal = Math.round(
    items.reduce(
      (acc, it) => acc + it.quantity * it.unitPrice * (it.taxPct / 100),
      0
    )
  );
  return {
    subtotal,
    taxTotal,
    grandTotal: Math.round(subtotal + taxTotal),
  };
}

export function mapComandaOrderToInvoiceItems(
  ord: ComandaOrderOption,
  products: ProductOption[],
  comandaMenu: ComandaMenuOption[],
  hasInventario: boolean
): InvoiceItemRecord[] {
  return (ord.items || []).map((it) => {
    const candidateId = (it.productId || '').trim();
    const isMenuDish = !candidateId || candidateId.toLowerCase().startsWith('mnu-');
    const matchedWarehouseProd =
      !isMenuDish && hasInventario
        ? products.find(
            (p) =>
              p.id === candidateId ||
              p.code.toUpperCase() === candidateId.toUpperCase()
          )
        : undefined;
    const menuRef = comandaMenu.find((m) => m.id === candidateId);

    const resolvedProdId = matchedWarehouseProd ? matchedWarehouseProd.id : '';
    const resolvedType: 'PRODUCTO' | 'SERVICIO' =
      resolvedProdId !== '' ? 'PRODUCTO' : 'SERVICIO';
    const qty = Math.max(1, Number(it.qty || 1));
    const unitPrice = Math.max(0, Number(it.price || 0));
    const taxPct = matchedWarehouseProd
      ? matchedWarehouseProd.taxPct
      : menuRef?.taxPct ?? 8;
    const code = matchedWarehouseProd?.code || menuRef?.code || 'GASTRO';
    const description = it.note ? `${it.name} (${it.note})` : it.name;

    return {
      productId: resolvedProdId,
      code,
      description,
      itemType: resolvedType,
      quantity: qty,
      unitPrice,
      taxPct,
      subtotal: Math.round(qty * unitPrice),
    };
  });
}

export function normalizeIncomingPayloadToDraft(
  payload: Record<string, unknown>,
  products: ProductOption[],
  allowWorkshop: boolean
): InvoiceStudioInitialDraft {
  const str = (val: unknown) => (typeof val === 'string' ? val.trim() : '');
  const rawCustId = str(payload.customerId);
  const rawCustName = str(payload.customerName) || str(payload.guestName);
  const rawCustNit = str(payload.customerNit);
  const rawVehId = str(payload.vehicleId);
  const rawPlate = str(payload.plate).toUpperCase();
  const rawMechId = str(payload.mechanicId);
  const rawOrderId = str(payload.linkedWorkOrderId);
  const rawRoomId = str(payload.linkedRoomId);
  const rawTableId = str(payload.linkedTableId);

  const detectedType: InvoiceTypeKey = rawTableId
    ? 'COMANDA'
    : allowWorkshop && (rawPlate || rawVehId || rawOrderId)
    ? 'TALLER'
    : 'MOSTRADOR';

  const normalizedItems: InvoiceItemRecord[] = [];
  if (Array.isArray(payload.items)) {
    for (const raw of payload.items) {
      if (!raw || typeof raw !== 'object') continue;
      const rec = raw as Record<string, unknown>;
      const rawKind = String(rec.itemType ?? rec.kind ?? 'PRODUCTO')
        .trim()
        .toUpperCase();
      const candidateProdId = String(rec.productId ?? rec.refId ?? '').trim();
      const isServiceKind =
        rawKind === 'SERVICIO' || candidateProdId.toLowerCase().startsWith('mnu-');
      const matchedProduct =
        !isServiceKind && candidateProdId !== ''
          ? products.find(
              (p) =>
                p.id === candidateProdId ||
                p.code.toUpperCase() === candidateProdId.toUpperCase()
            )
          : undefined;

      const resolvedProdId = !isServiceKind && matchedProduct ? matchedProduct.id : '';
      const qty = Math.max(1, Number(rec.quantity ?? rec.qty ?? 1) || 1);
      const unitPrice = Math.max(0, Number(rec.unitPrice ?? rec.price ?? 0) || 0);
      const taxPct = Math.max(0, Number(rec.taxPct ?? 0) || 0);
      const description = String(
        rec.description ?? rec.name ?? 'Concepto comercial'
      ).trim();
      const code = String(rec.code ?? 'ITEM').trim() || 'ITEM';

      normalizedItems.push({
        productId: resolvedProdId,
        code,
        description,
        itemType: resolvedProdId !== '' ? 'PRODUCTO' : 'SERVICIO',
        quantity: qty,
        unitPrice,
        taxPct,
        subtotal: Math.round(qty * unitPrice),
        workerId: typeof rec.workerId === 'string' ? rec.workerId : undefined,
        workerName: typeof rec.workerName === 'string' ? rec.workerName : undefined,
      });
    }
  }

  return {
    editingInvoice: null,
    invoiceType: detectedType,
    customerId: rawCustId,
    customerName: rawCustName,
    customerNit: rawCustNit,
    vehicleId: allowWorkshop ? rawVehId : '',
    plate: allowWorkshop ? rawPlate : '',
    currentKm: allowWorkshop ? formatKmText(payload.currentKm) : '',
    nextOilKm: allowWorkshop ? formatKmText(payload.nextOilKm) : '',
    mechanicId: allowWorkshop ? rawMechId : '',
    workOrderId: allowWorkshop ? rawOrderId : '',
    linkedRoomId: rawRoomId,
    linkedTableId: rawTableId,
    items: normalizedItems,
  };
}
