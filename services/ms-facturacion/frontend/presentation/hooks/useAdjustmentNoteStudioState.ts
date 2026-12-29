import { useEffect, useMemo, useState } from 'react';
import { useLicensing, useToast } from '@platform/ui-sdk';
import type {
  AdjustmentNoteRecord,
  AdjustmentNoteSubmitPayload,
  InvoiceItemRecord,
  InvoiceRecord,
  NoteKindKey,
  SaveModeKey,
} from '../../domain/models';
import {
  computeNoteTotals,
  defaultReasonLabel,
  resolveDianStage,
} from '../../domain/rules';

interface UseAdjustmentNoteStudioParams {
  open: boolean;
  invoices: InvoiceRecord[];
  preselectedInvoiceId?: string;
  editingNote?: AdjustmentNoteRecord | null;
  onSubmit: (payload: AdjustmentNoteSubmitPayload) => void;
}

export function useAdjustmentNoteStudioState({
  open,
  invoices,
  preselectedInvoiceId,
  editingNote,
  onSubmit,
}: UseAdjustmentNoteStudioParams) {
  const { hasService } = useLicensing();
  const { toast } = useToast();
  const hasInventario = hasService('ms-inventario');

  const eligibleInvoices = useMemo(
    () =>
      invoices.filter(
        (inv) =>
          (inv.docStatus || 'CONFIRMADA') === 'CONFIRMADA' ||
          inv.id === editingNote?.invoiceId
      ),
    [invoices, editingNote]
  );

  const [noteKind, setNoteKind] = useState<NoteKindKey>('CREDIT');
  const [invoiceId, setInvoiceId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerNit, setCustomerNit] = useState('');
  const [reasonCode, setReasonCode] = useState('1');
  const [reasonDescription, setReasonDescription] = useState(
    defaultReasonLabel('CREDIT', '1')
  );
  const [restockInventory, setRestockInventory] = useState(true);
  const [items, setItems] = useState<InvoiceItemRecord[]>([]);

  useEffect(() => {
    if (!open) return;

    if (editingNote) {
      setNoteKind(editingNote.noteKind);
      setInvoiceId(editingNote.invoiceId);
      setCustomerName(editingNote.customerName);
      setCustomerNit(editingNote.customerNit);
      setReasonCode(editingNote.reasonCode || '1');
      setReasonDescription(editingNote.reasonDescription || '');
      setRestockInventory(Boolean(editingNote.restockInventory));
      setItems((editingNote.items || []).map((it) => ({ ...it })));
      return;
    }

    const initialInv =
      eligibleInvoices.find((iv) => iv.id === preselectedInvoiceId) ||
      eligibleInvoices[0];

    setNoteKind('CREDIT');
    setReasonCode('1');
    setReasonDescription(defaultReasonLabel('CREDIT', '1'));
    setRestockInventory(true);

    if (initialInv) {
      setInvoiceId(initialInv.id);
      setCustomerName(initialInv.customerName);
      setCustomerNit(initialInv.customerNit);
      setItems((initialInv.items || []).map((it) => ({ ...it })));
    } else {
      setInvoiceId('');
      setCustomerName('');
      setCustomerNit('');
      setItems([]);
    }
  }, [open, editingNote, preselectedInvoiceId, eligibleInvoices]);

  const selectedInvoice = eligibleInvoices.find((iv) => iv.id === invoiceId);
  const isConfirmedEdit = Boolean(editingNote) && editingNote?.docStatus === 'CONFIRMADA';
  const editingStage = editingNote
    ? resolveDianStage(editingNote.dianStage, editingNote.cude)
    : 'SIN_ENVIAR';

  const handleSelectInvoice = (nextId: string) => {
    setInvoiceId(nextId);
    const inv = eligibleInvoices.find((iv) => iv.id === nextId);
    if (inv) {
      setCustomerName(inv.customerName);
      setCustomerNit(inv.customerNit);
      if (noteKind === 'CREDIT') {
        setItems((inv.items || []).map((it) => ({ ...it })));
      }
    }
  };

  const handleChangeKind = (nextKind: NoteKindKey) => {
    setNoteKind(nextKind);
    setReasonCode('1');
    setReasonDescription(defaultReasonLabel(nextKind, '1'));
    if (nextKind === 'DEBIT') {
      setRestockInventory(false);
      if (!editingNote) {
        setItems([
          {
            productId: '',
            code: 'AJ-ND',
            description: 'Cargo adicional sobre factura comercial',
            itemType: 'SERVICIO',
            quantity: 1,
            unitPrice: 50000,
            taxPct: 19,
            subtotal: 50000,
          },
        ]);
      }
    } else if (selectedInvoice && !editingNote) {
      setRestockInventory(true);
      setItems((selectedInvoice.items || []).map((it) => ({ ...it })));
    }
  };

  const handleChangeReasonCode = (code: string) => {
    setReasonCode(code);
    setReasonDescription(defaultReasonLabel(noteKind, code));
    if (noteKind === 'CREDIT' && code === '2' && selectedInvoice) {
      setItems((selectedInvoice.items || []).map((it) => ({ ...it })));
    }
  };

  const updateItem = (idx: number, patch: Partial<InvoiceItemRecord>) => {
    setItems((prev) => {
      const copy = [...prev];
      const next = { ...copy[idx], ...patch };
      if (next.quantity <= 0) {
        copy.splice(idx, 1);
      } else {
        next.subtotal = Math.round(next.quantity * next.unitPrice);
        copy[idx] = next;
      }
      return copy;
    });
  };

  const addCustomConcept = (desc: string, price: number, taxPct: number): boolean => {
    const cleanDesc = desc.trim();
    const cleanTax = Math.max(0, Math.min(100, taxPct));
    if (!cleanDesc || price <= 0) {
      toast('Ingresa descripción y valor mayor a cero para el concepto de ajuste');
      return false;
    }
    setItems((prev) => [
      ...prev,
      {
        productId: '',
        code: noteKind === 'DEBIT' ? 'AJ-ND' : 'AJ-NC',
        description: cleanDesc,
        itemType: 'SERVICIO',
        quantity: 1,
        unitPrice: price,
        taxPct: cleanTax,
        subtotal: Math.round(price),
      },
    ]);
    return true;
  };

  const reloadItemsFromInvoice = () => {
    if (selectedInvoice) {
      setItems((selectedInvoice.items || []).map((it) => ({ ...it })));
    }
  };

  const totals = computeNoteTotals(items);

  const submit = (saveMode: SaveModeKey) => {
    if (!invoiceId) {
      toast('Selecciona una factura confirmada de referencia');
      return;
    }
    if (items.length === 0) {
      toast('Agrega al menos un concepto o ítem en la nota');
      return;
    }
    onSubmit({
      editingNoteId: editingNote?.id,
      saveMode,
      noteKind,
      invoiceId,
      customerName: customerName.trim(),
      customerNit: customerNit.trim(),
      reasonCode,
      reasonDescription:
        reasonDescription.trim() || defaultReasonLabel(noteKind, reasonCode),
      restockInventory: noteKind === 'CREDIT' && restockInventory,
      items,
    });
  };

  return {
    hasInventario,
    eligibleInvoices,
    selectedInvoice,
    isConfirmedEdit,
    editingStage,
    noteKind,
    invoiceId,
    customerName,
    setCustomerName,
    customerNit,
    setCustomerNit,
    reasonCode,
    reasonDescription,
    setReasonDescription,
    restockInventory,
    setRestockInventory,
    items,
    totals,
    handleSelectInvoice,
    handleChangeKind,
    handleChangeReasonCode,
    updateItem,
    addCustomConcept,
    reloadItemsFromInvoice,
    submit,
  };
}
