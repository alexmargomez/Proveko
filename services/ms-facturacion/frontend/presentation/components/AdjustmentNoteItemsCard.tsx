import React, { useState } from 'react';
import { PkSimpleSelect, formatCop } from '@platform/ui-sdk';
import type {
  InvoiceItemRecord,
  InvoiceRecord,
  NoteKindKey,
  NoteTotalsPreview,
} from '../../domain/models';

export interface AdjustmentNoteItemsCardProps {
  noteKind: NoteKindKey;
  selectedInvoice: InvoiceRecord | undefined;
  isConfirmedEdit: boolean;
  items: InvoiceItemRecord[];
  totals: NoteTotalsPreview;
  onReloadFromInvoice: () => void;
  onUpdateItem: (idx: number, patch: Partial<InvoiceItemRecord>) => void;
  onAddCustomConcept: (desc: string, price: number, taxPct: number) => boolean;
}

export const AdjustmentNoteItemsCard: React.FC<AdjustmentNoteItemsCardProps> = ({
  noteKind,
  selectedInvoice,
  isConfirmedEdit,
  items,
  totals,
  onReloadFromInvoice,
  onUpdateItem,
  onAddCustomConcept,
}) => {
  const [newDesc, setNewDesc] = useState('');
  const [newPrice, setNewPrice] = useState('35000');
  const [newTaxPct, setNewTaxPct] = useState('19');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onAddCustomConcept(
      newDesc,
      Number(newPrice || 0),
      Number(newTaxPct || 0)
    );
    if (ok) setNewDesc('');
  };

  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">📋 Conceptos e Ítems Objeto de Ajuste</div>
        {noteKind === 'CREDIT' && selectedInvoice && !isConfirmedEdit && (
          <button
            type="button"
            className="pk-btn pk-btn-outline pk-btn-sm"
            onClick={onReloadFromInvoice}
          >
            🔄 Cargar Ítems de {selectedInvoice.id}
          </button>
        )}
      </div>
      <div className="pk-card-body pk-stack">
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Cant.</th>
                <th>Vr. Unitario</th>
                <th>Subtotal</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((it, idx) => (
                <tr key={`${it.code}-${idx}`}>
                  <td>
                    <strong>{it.description}</strong>
                    <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                      {it.code} • IVA {it.taxPct}%
                      {it.productId ? ' • Producto Catálogo' : ''}
                    </div>
                  </td>
                  <td style={{ width: 84 }}>
                    <input
                      type="number"
                      min={1}
                      value={it.quantity}
                      onChange={(e) =>
                        onUpdateItem(idx, { quantity: Number(e.target.value || 1) })
                      }
                      style={{
                        width: 68,
                        padding: '6px 8px',
                        borderRadius: 8,
                        border: '1px solid var(--pk-border-strong)',
                      }}
                    />
                  </td>
                  <td style={{ width: 124 }}>
                    <input
                      type="number"
                      min={1}
                      value={it.unitPrice}
                      onChange={(e) =>
                        onUpdateItem(idx, { unitPrice: Number(e.target.value || 0) })
                      }
                      style={{
                        width: 108,
                        padding: '6px 8px',
                        borderRadius: 8,
                        border: '1px solid var(--pk-border-strong)',
                      }}
                    />
                  </td>
                  <td>
                    <strong>{formatCop(it.quantity * it.unitPrice)}</strong>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="pk-btn pk-btn-danger pk-btn-sm"
                      onClick={() => onUpdateItem(idx, { quantity: 0 })}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 20 }}
                  >
                    Agrega un concepto o carga los ítems de la factura.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <form
          onSubmit={handleAdd}
          style={{ borderTop: '1px solid #e2e8f0', paddingTop: 14 }}
        >
          <div
            style={{
              fontSize: 12.5,
              fontWeight: 800,
              color: 'var(--pk-navy)',
              marginBottom: 10,
            }}
          >
            ➕ Agregar Línea de Ajuste Libre
          </div>
          <div className="pk-form-grid cols-2">
            <div className="pk-field pk-col-span-full">
              <label>Descripción del Concepto</label>
              <input
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Ej: Descuento pronto pago / Recargo flete"
              />
            </div>
            <div className="pk-field">
              <label>Valor ($)</label>
              <input
                type="number"
                min={1}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
              />
            </div>
            <PkSimpleSelect
              label="IVA (%)"
              value={newTaxPct}
              onChange={setNewTaxPct}
              searchable={false}
              options={[
                { value: '0', label: '0% — Sin IVA' },
                { value: '5', label: '5% — Reducido' },
                { value: '19', label: '19% — General' },
              ]}
            />
            <div className="pk-form-actions pk-col-span-full">
              <button type="submit" className="pk-btn pk-btn-outline pk-btn-sm">
                + Añadir Línea a la Nota
              </button>
            </div>
          </div>
        </form>

        <div
          style={{
            padding: '14px 16px',
            borderRadius: 12,
            background: '#f8fafc',
            border: '1px solid var(--pk-border)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <span>Subtotal Base:</span>
            <strong>{formatCop(totals.subtotal)}</strong>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 13,
              marginTop: 4,
            }}
          >
            <span>IVA Ajuste:</span>
            <strong>{formatCop(totals.taxTotal)}</strong>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 17,
              fontWeight: 900,
              marginTop: 8,
              paddingTop: 8,
              borderTop: '1px solid #cbd5e1',
              color: 'var(--pk-primary)',
            }}
          >
            <span>TOTAL NOTA:</span>
            <span>{formatCop(totals.grandTotal)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
