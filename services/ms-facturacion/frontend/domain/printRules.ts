import type {
  AdjustmentNoteRecord,
  CustomerOption,
  InvoiceRecord,
  QuoteRecord,
} from './models';

export function buildInvoicePrintPayload(
  inv: InvoiceRecord,
  customers: CustomerOption[]
): Record<string, unknown> {
  const cust = customers.find((c) => c.id === inv.customerId);
  const extra: Record<string, string> = {};
  if (inv.plate) extra['Placa'] = inv.plate;
  if (inv.workshopMeta?.vehicleBrand) extra['Vehículo'] = inv.workshopMeta.vehicleBrand;
  if (inv.workshopMeta?.currentKm) extra['Kilometraje'] = inv.workshopMeta.currentKm;
  if (inv.workshopMeta?.nextOilKm) extra['Próximo Aceite'] = inv.workshopMeta.nextOilKm;
  if (inv.workshopMeta?.workOrderId) extra['Orden de Servicio'] = inv.workshopMeta.workOrderId;
  if (inv.mechanicName) extra['Técnico / Mecánico'] = inv.mechanicName;
  if (inv.purchaseOrderRef) extra['Orden de Compra'] = inv.purchaseOrderRef;
  if (inv.dueDate) extra['Vencimiento'] = inv.dueDate;
  if (inv.cufe) {
    extra['CUFE'] = inv.cufe;
    extra['Estado DIAN'] = inv.dianStatus || 'ACEPTADA DIAN';
  }
  return {
    document_type: inv.cufe
      ? 'FACTURA ELECTRÓNICA DE VENTA'
      : inv.docStatus === 'BORRADOR'
      ? 'BORRADOR DE FACTURA COMERCIAL'
      : 'FACTURA DE VENTA COMERCIAL',
    layout_variant: inv.layoutVariant || undefined,
    document_number: inv.id,
    issue_date: inv.issueDate || inv.date,
    customer_name: inv.customerName,
    customer_nit: inv.customerNit,
    customer_phone: inv.customerPhone || cust?.phone,
    customer_address:
      inv.customerAddress ||
      (cust ? `${cust.address || ''} ${cust.city || ''}`.trim() : undefined),
    payment_method: inv.paymentMethod,
    extra_fields: extra,
    items: inv.items.map((it) => ({
      code: it.code,
      description: it.description,
      quantity: it.quantity,
      unit_price: it.unitPrice,
      tax_pct: it.taxPct,
      subtotal: it.subtotal,
    })),
    subtotal: inv.subtotal,
    discount_total: inv.discountTotal,
    tax_total: inv.taxTotal,
    grand_total: inv.total,
    pending_balance: inv.pendingBalance,
    notes: inv.notes,
  };
}

export function buildNotePrintPayload(note: AdjustmentNoteRecord): Record<string, unknown> {
  return {
    document_type:
      note.noteKind === 'DEBIT'
        ? 'NOTA DÉBITO ELECTRÓNICA'
        : 'NOTA CRÉDITO ELECTRÓNICA',
    document_number: note.id,
    issue_date: note.issueDate,
    customer_name: note.customerName,
    customer_nit: note.customerNit,
    extra_fields: {
      'Factura Referenciada': note.invoiceId,
      'Causal DIAN': `${note.reasonCode} — ${note.reasonDescription}`,
      ...(note.cude ? { CUDE: note.cude } : {}),
      ...(note.referencedCufe ? { 'CUFE Factura': note.referencedCufe } : {}),
    },
    items: (note.items || []).map((it) => ({
      code: it.code,
      description: it.description,
      quantity: it.quantity,
      unit_price: it.unitPrice,
      tax_pct: it.taxPct,
      subtotal: it.subtotal,
    })),
    subtotal: note.subtotal,
    tax_total: note.taxTotal,
    grand_total: note.total,
    notes: note.reasonDescription,
  };
}

export function buildQuotePrintPayload(q: QuoteRecord): Record<string, unknown> {
  return {
    document_type: 'COTIZACIÓN COMERCIAL',
    document_number: q.id,
    issue_date: q.createdAt,
    customer_name: q.customerName,
    customer_nit: q.customerNit,
    extra_fields: {
      'Válida Hasta': q.validUntil || '',
      Estado: q.status || 'Vigente',
    },
    items: (q.items || []).map((it) => ({
      code: it.code,
      description: it.description,
      quantity: it.quantity,
      unit_price: it.unitPrice,
      tax_pct: it.taxPct,
      subtotal: it.subtotal,
    })),
    subtotal: q.subtotal,
    tax_total: q.taxTotal,
    grand_total: q.total,
    notes: q.notes,
  };
}
