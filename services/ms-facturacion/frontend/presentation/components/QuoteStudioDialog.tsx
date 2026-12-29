import React, { useEffect, useState } from 'react';
import {
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkSelect,
  formatCop,
  useToast,
} from '@platform/ui-sdk';
import type {
  CreateQuoteInput,
  CustomerOption,
  InvoiceItemRecord,
  ProductOption,
} from '../../domain/models';
import { defaultValidUntilDate } from '../../domain/rules';

export interface QuoteStudioDialogProps {
  open: boolean;
  busy: boolean;
  nextQuoteNumber: string;
  customers: CustomerOption[];
  products: ProductOption[];
  hasClientes: boolean;
  lastCreatedCustomerId: string;
  onClose: () => void;
  onOpenNewCustomerModal: () => void;
  onSaveQuote: (input: CreateQuoteInput) => Promise<boolean>;
}

export const QuoteStudioDialog: React.FC<QuoteStudioDialogProps> = ({
  open,
  busy,
  nextQuoteNumber,
  customers,
  products,
  hasClientes,
  lastCreatedCustomerId,
  onClose,
  onOpenNewCustomerModal,
  onSaveQuote,
}) => {
  const { toast } = useToast();
  const [customerId, setCustomerId] = useState('');
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState('1');
  const [items, setItems] = useState<InvoiceItemRecord[]>([]);
  const [validUntil, setValidUntil] = useState(defaultValidUntilDate);
  const [notes, setNotes] = useState('Precios sujetos a disponibilidad de inventario.');

  useEffect(() => {
    if (products.length > 0) setProductId((prev) => prev || products[0].id);
  }, [products]);

  useEffect(() => {
    if (customers.length > 0) setCustomerId((prev) => prev || customers[0].id);
  }, [customers]);

  useEffect(() => {
    if (lastCreatedCustomerId) setCustomerId(lastCreatedCustomerId);
  }, [lastCreatedCustomerId]);

  const handleAddLine = () => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) {
      toast('Selecciona un producto del catálogo para cotizar');
      return;
    }
    const q = Math.max(1, Number(qty || 1));
    setItems((prev) => [
      ...prev,
      {
        productId: prod.id,
        code: prod.code,
        description: prod.name,
        itemType: 'PRODUCTO',
        quantity: q,
        unitPrice: prod.salePrice,
        taxPct: prod.taxPct,
        subtotal: Math.round(q * prod.salePrice),
      },
    ]);
  };

  const handleSave = async () => {
    if (items.length === 0) {
      toast('Agrega al menos un producto a la cotización');
      return;
    }
    const selectedCust = customers.find((c) => c.id === customerId);
    const ok = await onSaveQuote({
      customerId,
      customerName: selectedCust?.name || 'Cliente Comercial',
      customerNit: selectedCust?.nit || '',
      validUntil,
      notes,
      items,
    });
    if (ok) {
      setItems([]);
      onClose();
    }
  };

  const quoteSub = items.reduce((acc, it) => acc + it.quantity * it.unitPrice, 0);
  const customerSelectItems: CustomerOption[] = [
    { id: '', nit: '222222222222', name: 'Cliente Comercial General' },
    ...customers,
  ];

  return (
    <PkFullscreenDialog
      open={open}
      onClose={onClose}
      title="📄 Estudio de Propuesta y Cotización Comercial"
      subtitle="Elabora propuestas comerciales formales con precios del catálogo central y vigencia controlada."
      badge={{ label: nextQuoteNumber, tone: 'blue' }}
      footerLeft={
        <strong style={{ fontSize: 18, color: 'var(--pk-navy)' }}>
          Subtotal Cotizado: {formatCop(quoteSub)}
        </strong>
      }
      footerActions={
        <>
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="button"
            className="pk-btn pk-btn-primary"
            disabled={busy}
            onClick={() => void handleSave()}
          >
            💾 Guardar Cotización ({nextQuoteNumber})
          </button>
        </>
      }
    >
      <div className="pk-card">
        <div className="pk-card-body pk-stack">
          <div className="pk-form-grid">
            <PkAutoCodeInput label="N° Cotización" value={nextQuoteNumber} />
            <PkSelect
              label="Cliente Destinatario"
              items={customerSelectItems}
              value={customerId}
              onChange={setCustomerId}
              getValue={(c) => c.id}
              getLabel={(c) => `${c.name} (${c.nit})`}
              onCreateNew={hasClientes ? onOpenNewCustomerModal : undefined}
              createLabel="+ Nuevo Cliente"
              searchable
            />
            <div className="pk-field">
              <label>Válida Hasta</label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
            </div>
          </div>

          {products.length > 0 && (
            <div className="pk-form-grid">
              <div className="pk-col-span-2">
                <PkSelect
                  label="Producto del Catálogo"
                  items={products}
                  value={productId}
                  onChange={setProductId}
                  getValue={(p) => p.id}
                  getLabel={(p) => `${p.code} — ${p.name} (${formatCop(p.salePrice)})`}
                  searchable
                />
              </div>
              <div className="pk-field">
                <label>Cantidad</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                  />
                  <button
                    type="button"
                    className="pk-btn pk-btn-primary"
                    onClick={handleAddLine}
                  >
                    + Agregar
                  </button>
                </div>
              </div>
            </div>
          )}

          {items.length > 0 && (
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Descripción</th>
                    <th>Cant.</th>
                    <th>Vr. Unitario</th>
                    <th>Subtotal</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, idx) => (
                    <tr key={`${it.code}-${idx}`}>
                      <td>{it.code}</td>
                      <td>{it.description}</td>
                      <td>{it.quantity}</td>
                      <td>{formatCop(it.unitPrice)}</td>
                      <td>
                        <strong>{formatCop(it.quantity * it.unitPrice)}</strong>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="pk-btn pk-btn-danger pk-btn-sm"
                          onClick={() =>
                            setItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="pk-field">
            <label>Condiciones Comerciales y Validez</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
      </div>
    </PkFullscreenDialog>
  );
};
