import React from 'react';
import {
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkProcessNodes,
  PkSelect,
  PkSimpleSelect,
  PkTypeCards,
  formatCop,
} from '@platform/ui-sdk';
import type {
  AdjustmentNoteRecord,
  AdjustmentNoteSubmitPayload,
  InvoiceRecord,
  NoteKindKey,
} from '../../domain/models';
import { CREDIT_REASONS, DEBIT_REASONS, buildFourStageNodes } from '../../domain/rules';
import { useAdjustmentNoteStudioState } from '../hooks/useAdjustmentNoteStudioState';
import { AdjustmentNoteItemsCard } from './AdjustmentNoteItemsCard';

export interface AdjustmentNoteStudioDialogProps {
  open: boolean;
  onClose: () => void;
  busy: boolean;
  invoices: InvoiceRecord[];
  nextCreditNoteNumber: string;
  nextDebitNoteNumber: string;
  preselectedInvoiceId?: string;
  editingNote?: AdjustmentNoteRecord | null;
  onSubmit: (payload: AdjustmentNoteSubmitPayload) => void;
}

export const AdjustmentNoteStudioDialog: React.FC<AdjustmentNoteStudioDialogProps> = ({
  open,
  onClose,
  busy,
  invoices,
  nextCreditNoteNumber,
  nextDebitNoteNumber,
  preselectedInvoiceId,
  editingNote,
  onSubmit,
}) => {
  const st = useAdjustmentNoteStudioState({
    open, invoices, preselectedInvoiceId, editingNote, onSubmit,
  });

  const nextOfficialCode = editingNote
    ? editingNote.id
    : st.noteKind === 'DEBIT'
    ? nextDebitNoteNumber
    : nextCreditNoteNumber;

  const steps = editingNote
    ? buildFourStageNodes(editingNote.docStatus, editingNote.dianStage, editingNote.cude, 'CUDE')
    : buildFourStageNodes('BORRADOR', 'SIN_ENVIAR', '', 'CUDE');

  const badgeTone =
    st.editingStage === 'RECHAZADA' ? 'rose' : st.noteKind === 'DEBIT' ? 'blue' : 'amber';

  return (
    <PkFullscreenDialog
      open={open}
      onClose={onClose}
      title={
        editingNote
          ? `✏️ Editar Nota ${editingNote.id}`
          : '↩️ Estudio Electrónico de Notas Crédito y Notas Débito'
      }
      subtitle="Referencia una factura comercial confirmada, selecciona la causal DIAN y define el impacto en inventario, cartera CxC y firma CUDE."
      badge={{ label: `Consecutivo: ${nextOfficialCode}`, tone: badgeTone }}
      subheader={
        <div className="pk-stack" style={{ gap: 12 }}>
          <div style={{ padding: '8px 14px', background: '#ffffff', borderRadius: 12, border: '1px solid var(--pk-border)' }}>
            <PkProcessNodes steps={steps} compact />
          </div>
          <PkTypeCards
            label="Naturaleza Contable y Fiscal del Documento de Ajuste"
            disabled={st.isConfirmedEdit}
            value={st.noteKind}
            onChange={(v) => st.handleChangeKind(v as NoteKindKey)}
            options={[
              {
                key: 'CREDIT',
                icon: '↩️',
                title: 'Nota Crédito Electrónica (NC)',
                description: 'Disminuye saldo CxC / valor facturado y permite reingresar unidades devueltas a inventario.',
                badge: nextCreditNoteNumber,
              },
              {
                key: 'DEBIT',
                icon: '📈',
                title: 'Nota Débito Electrónica (ND)',
                description: 'Incrementa el valor comercial exigible por intereses, fletes o ajustes posteriores.',
                badge: nextDebitNoteNumber,
              },
            ]}
          />
        </div>
      }
      footerLeft={
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--pk-muted)', fontWeight: 700 }}>
            IMPACTO TOTAL DE LA NOTA ({st.noteKind === 'CREDIT' ? 'CRÉDITO' : 'DÉBITO'})
          </div>
          <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--pk-navy)' }}>
            {formatCop(st.totals.grandTotal)}
          </div>
        </div>
      }
      footerActions={
        <>
          <button type="button" className="pk-btn pk-btn-outline" disabled={busy} onClick={onClose}>
            Cancelar
          </button>
          {!st.isConfirmedEdit && (
            <button type="button" className="pk-btn pk-btn-amber" disabled={busy} onClick={() => st.submit('DRAFT')}>
              💾 Guardar Borrador
            </button>
          )}
          <button type="button" className="pk-btn pk-btn-primary" disabled={busy} onClick={() => st.submit('CONFIRM')}>
            {st.isConfirmedEdit
              ? '💾 Guardar Corrección Fiscal'
              : `✅ Confirmar ${st.noteKind === 'DEBIT' ? 'Nota Débito' : 'Nota Crédito'}`}
          </button>
        </>
      }
    >
      <div className="pk-grid-2" style={{ alignItems: 'start' }}>
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">🔗 Factura Origen, Causal DIAN e Inventario</div>
          </div>
          <div className="pk-card-body pk-stack">
            <div className="pk-form-grid cols-2">
              <PkAutoCodeInput label="Consecutivo Nota" value={nextOfficialCode} />
              <PkSelect
                label="Factura Comercial Referenciada"
                disabled={st.isConfirmedEdit}
                items={st.eligibleInvoices}
                value={st.invoiceId}
                onChange={st.handleSelectInvoice}
                getValue={(iv) => iv.id}
                getLabel={(iv) => `${iv.id} — ${iv.customerName} (${formatCop(iv.total)})`}
                searchable
              />
              <div className="pk-field">
                <label>Adquiriente / Razón Social</label>
                <input value={st.customerName} onChange={(e) => st.setCustomerName(e.target.value)} />
              </div>
              <div className="pk-field">
                <label>NIT Tributario</label>
                <input value={st.customerNit} onChange={(e) => st.setCustomerNit(e.target.value)} />
              </div>
            </div>

            {st.selectedInvoice && (
              <div style={{ padding: '12px 14px', borderRadius: 10, background: '#f8fafc', border: '1px solid var(--pk-border)', fontSize: 12.5 }}>
                <div>
                  <strong>Factura Base:</strong> {st.selectedInvoice.id} • Total:{' '}
                  <strong>{formatCop(st.selectedInvoice.total)}</strong> • Saldo CxC:{' '}
                  <strong>{formatCop(st.selectedInvoice.pendingBalance)}</strong>
                </div>
                {st.selectedInvoice.cufe && (
                  <div style={{ fontSize: 10.5, color: '#065f46', fontFamily: 'monospace', marginTop: 4, wordBreak: 'break-all' }}>
                    CUFE Referenciado: {st.selectedInvoice.cufe}
                  </div>
                )}
              </div>
            )}

            <PkSimpleSelect
              label="Código Concepto Estándar DIAN"
              value={st.reasonCode}
              onChange={st.handleChangeReasonCode}
              searchable={false}
              options={st.noteKind === 'DEBIT' ? DEBIT_REASONS : CREDIT_REASONS}
            />

            <div className="pk-field">
              <label>Sustento Detallado del Ajuste</label>
              <input
                value={st.reasonDescription}
                onChange={(e) => st.setReasonDescription(e.target.value)}
                placeholder="Describe el motivo comercial o técnico..."
              />
            </div>

            {st.noteKind === 'CREDIT' && (
              <div
                style={{
                  padding: '14px 16px', borderRadius: 12,
                  background: st.restockInventory ? '#ecfdf5' : '#f8fafc',
                  border: `1px solid ${st.restockInventory ? '#6ee7b7' : '#cbd5e1'}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                }}
              >
                <div>
                  <strong style={{ fontSize: 13, color: 'var(--pk-navy)' }}>
                    📦 Reingresar unidades al inventario de bodega
                  </strong>
                  <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                    {st.hasInventario
                      ? 'Al confirmar la Nota Crédito se generará entrada automática de stock para los productos devueltos.'
                      : 'Se registrará la marca logística de devolución de mercancía.'}
                  </div>
                </div>
                <input
                  type="checkbox"
                  disabled={st.isConfirmedEdit}
                  checked={st.restockInventory}
                  onChange={(e) => st.setRestockInventory(e.target.checked)}
                  style={{ width: 20, height: 20 }}
                />
              </div>
            )}
          </div>
        </div>

        <AdjustmentNoteItemsCard
          noteKind={st.noteKind}
          selectedInvoice={st.selectedInvoice}
          isConfirmedEdit={st.isConfirmedEdit}
          items={st.items}
          totals={st.totals}
          onReloadFromInvoice={st.reloadItemsFromInvoice}
          onUpdateItem={st.updateItem}
          onAddCustomConcept={st.addCustomConcept}
        />
      </div>
    </PkFullscreenDialog>
  );
};
