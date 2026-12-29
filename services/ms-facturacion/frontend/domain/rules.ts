import type {
  AdjustmentNoteRecord,
  DianStageKey,
  InvoiceRecord,
  NoteKindKey,
  ProcessStepSpec,
  UnifiedFiscalDocument,
} from './models';

export * from './invoiceCalcRules';
export * from './invoiceCartRules';
export * from './invoiceStudioRules';
export * from './printRules';

export const CREDIT_REASONS = [
  { value: '1', label: '1 — Devolución parcial de bienes o no aceptación de servicio' },
  { value: '2', label: '2 — Anulación total de factura electrónica' },
  { value: '3', label: '3 — Rebaja o descuento comercial posterior' },
  { value: '4', label: '4 — Ajuste de precio unitario facturado' },
  { value: '5', label: '5 — Otros conceptos de ajuste crédito' },
];

export const DEBIT_REASONS = [
  { value: '1', label: '1 — Intereses moratorios o financieros causados' },
  { value: '2', label: '2 — Gastos adicionales por cobrar (fletes, seguros)' },
  { value: '3', label: '3 — Mayor valor comercial pactado posterior' },
  { value: '4', label: '4 — Otros conceptos de ajuste débito' },
];

export const DIAN_REJECTION_RULE_OPTIONS = [
  {
    value: 'DIAN-RUT-04',
    label: 'DIAN-RUT-04 — Inconsistencia en NIT o dígito de verificación',
  },
  {
    value: 'DIAN-FAD-09',
    label: 'DIAN-FAD-09 — Razón social o dirección fiscal incompleta',
  },
  {
    value: 'DIAN-TAX-12',
    label: 'DIAN-TAX-12 — Diferencia aritmética en base gravable de IVA',
  },
];

export const DIAN_REJECTION_MESSAGES: Record<string, string> = {
  'DIAN-RUT-04':
    'Inconsistencia en datos tributarios o NIT del adquiriente frente al RUT',
  'DIAN-FAD-09':
    'Falta completar razón social exacta o dirección fiscal del adquiriente',
  'DIAN-TAX-12':
    'Discrepancia en tarifa o base gravable del impuesto sobre las ventas',
};

export function defaultReasonLabel(kind: NoteKindKey, code: string): string {
  const list = kind === 'DEBIT' ? DEBIT_REASONS : CREDIT_REASONS;
  const match = list.find((r) => r.value === code);
  return match ? match.label.replace(/^\d+\s*—\s*/, '') : '';
}

export function resolveDianStage(rawStage?: string, cufeOrCude?: string): DianStageKey {
  const clean = (rawStage || '').trim().toUpperCase();
  if (
    clean === 'ENVIADA' ||
    clean === 'ACEPTADA' ||
    clean === 'RECHAZADA' ||
    clean === 'SIN_ENVIAR'
  ) {
    return clean;
  }
  return cufeOrCude && cufeOrCude.trim() !== '' ? 'ACEPTADA' : 'SIN_ENVIAR';
}

export function buildFourStageNodes(
  docStatus?: string,
  dianStageRaw?: string,
  cufeOrCude?: string,
  hashLabel = 'CUFE'
): ProcessStepSpec[] {
  const status = (docStatus || 'CONFIRMADA').toUpperCase();
  const stage = resolveDianStage(dianStageRaw, cufeOrCude);

  if (status === 'BORRADOR') {
    return [
      { step: 1, label: 'Borrador', sublabel: 'Editable', status: 'active' },
      { step: 2, label: 'Confirmada', status: 'pending' },
      { step: 3, label: 'Envío DIAN', status: 'pending' },
      { step: 4, label: hashLabel, status: 'pending' },
    ];
  }
  if (stage === 'SIN_ENVIAR') {
    return [
      { step: 1, label: 'Borrador', status: 'done' },
      { step: 2, label: 'Confirmada', sublabel: 'Lista DIAN', status: 'done' },
      { step: 3, label: 'Envío DIAN', sublabel: 'Pendiente', status: 'active' },
      { step: 4, label: hashLabel, status: 'pending' },
    ];
  }
  if (stage === 'ENVIADA') {
    return [
      { step: 1, label: 'Borrador', status: 'done' },
      { step: 2, label: 'Confirmada', status: 'done' },
      { step: 3, label: 'Envío DIAN', sublabel: 'Transmitida', status: 'done' },
      { step: 4, label: hashLabel, sublabel: 'Validando', status: 'active' },
    ];
  }
  if (stage === 'RECHAZADA') {
    return [
      { step: 1, label: 'Borrador', status: 'done' },
      { step: 2, label: 'Confirmada', status: 'done' },
      { step: 3, label: 'Envío DIAN', status: 'done' },
      { step: 4, label: hashLabel, sublabel: 'Rechazada', status: 'error' },
    ];
  }
  return [
    { step: 1, label: 'Borrador', status: 'done' },
    { step: 2, label: 'Confirmada', status: 'done' },
    { step: 3, label: 'Envío DIAN', status: 'done' },
    { step: 4, label: hashLabel, sublabel: 'Validada', status: 'done' },
  ];
}

export function buildDianTwoStepNodes(
  stage: DianStageKey,
  trackId?: string,
  rejectionCode?: string,
  hashType: 'CUFE' | 'CUDE' = 'CUFE'
): ProcessStepSpec[] {
  if (stage === 'SIN_ENVIAR') {
    return [
      { step: 1, label: 'Paso 1 · Envío DIAN', sublabel: 'Sin transmitir', status: 'active' },
      { step: 2, label: `Paso 2 · ${hashType}`, sublabel: 'En espera', status: 'pending' },
    ];
  }
  if (stage === 'ENVIADA') {
    return [
      { step: 1, label: 'Paso 1 · Envío DIAN', sublabel: trackId || 'XML enviado', status: 'done' },
      { step: 2, label: `Paso 2 · ${hashType}`, sublabel: 'Esperando acuse', status: 'active' },
    ];
  }
  if (stage === 'RECHAZADA') {
    return [
      { step: 1, label: 'Paso 1 · Envío DIAN', sublabel: trackId || 'Transmitido', status: 'done' },
      { step: 2, label: `Paso 2 · ${hashType}`, sublabel: rejectionCode || 'Subsanar', status: 'error' },
    ];
  }
  return [
    { step: 1, label: 'Paso 1 · Envío DIAN', sublabel: trackId || 'Transmitido', status: 'done' },
    { step: 2, label: `Paso 2 · ${hashType}`, sublabel: `${hashType} firmado`, status: 'done' },
  ];
}

export function buildUnifiedFiscalDocuments(
  invoices: InvoiceRecord[],
  adjustmentNotes: AdjustmentNoteRecord[]
): UnifiedFiscalDocument[] {
  const out: UnifiedFiscalDocument[] = [];
  for (const inv of invoices) {
    if ((inv.docStatus || 'CONFIRMADA') === 'BORRADOR') continue;
    const stage = resolveDianStage(inv.dianStage, inv.cufe);
    out.push({
      key: `INVOICE::${inv.id}`,
      documentKind: 'INVOICE',
      id: inv.id,
      issueDate: inv.issueDate || inv.date || '',
      customerName: inv.customerName,
      customerNit: inv.customerNit,
      subtotal: inv.subtotal,
      taxTotal: inv.taxTotal,
      total: inv.total,
      dianStage: stage,
      hashValue: inv.cufe || '',
      hashType: 'CUFE',
      trackId: inv.trackId,
      rejectionCode: inv.rejectionCode,
      rejectionMessage: inv.rejectionMessage,
      attempts: inv.dianAttempts || (inv.cufe ? 1 : 0),
      editable:
        inv.editable ??
        (inv.docStatus !== 'ANULADA_NC' && stage !== 'ENVIADA' && stage !== 'ACEPTADA'),
      items: inv.items || [],
      rawInvoice: inv,
    });
  }
  for (const note of adjustmentNotes) {
    if ((note.docStatus || 'CONFIRMADA') === 'BORRADOR') continue;
    const docKind = note.noteKind === 'DEBIT' ? 'DEBIT_NOTE' : 'CREDIT_NOTE';
    const stage = resolveDianStage(note.dianStage, note.cude);
    out.push({
      key: `${docKind}::${note.id}`,
      documentKind: docKind,
      id: note.id,
      issueDate: note.issueDate,
      customerName: note.customerName,
      customerNit: note.customerNit,
      subtotal: note.subtotal,
      taxTotal: note.taxTotal,
      total: note.total,
      dianStage: stage,
      hashValue: note.cude || '',
      hashType: 'CUDE',
      referencedId: note.invoiceId,
      trackId: note.trackId,
      rejectionCode: note.rejectionCode,
      rejectionMessage: note.rejectionMessage,
      attempts: note.dianAttempts || (note.cude ? 1 : 0),
      editable: note.editable ?? (stage !== 'ENVIADA' && stage !== 'ACEPTADA'),
      items: note.items || [],
      rawNote: note,
    });
  }
  return out;
}
