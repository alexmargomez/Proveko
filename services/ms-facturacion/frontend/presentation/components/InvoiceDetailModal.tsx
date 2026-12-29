import React from 'react';
import {
  PkModal,
  PkPrintButton,
  PkProcessNodes,
  formatCop,
} from '@platform/ui-sdk';
import type {
  AdjustmentNoteRecord,
  CustomerOption,
  InvoiceRecord,
} from '../../domain/models';
import {
  buildFourStageNodes,
  buildInvoicePrintPayload,
  operationalRefForInvoice,
  resolveDianStage,
} from '../../domain/rules';

export interface InvoiceDetailModalProps {
  invoice: InvoiceRecord | null;
  customers: CustomerOption[];
  adjustmentNotes: AdjustmentNoteRecord[];
  onClose: () => void;
  onEditInvoice: (inv: InvoiceRecord) => void;
}

export const InvoiceDetailModal: React.FC<InvoiceDetailModalProps> = ({
  invoice,
  customers,
  adjustmentNotes,
  onClose,
  onEditInvoice,
}) => {
  const linkedNotes = invoice
    ? adjustmentNotes.filter((n) => n.invoiceId === invoice.id)
    : [];

  return (
    <PkModal
      open={Boolean(invoice)}
      title={`🧾 Expediente y Trazabilidad — ${invoice?.id || ''}`}
      onClose={onClose}
      maxWidth={760}
    >
      {invoice && (
        <div className="pk-stack">
          <PkProcessNodes
            steps={buildFourStageNodes(invoice.docStatus, invoice.dianStage, invoice.cufe)}
            compact
          />

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 12,
              background: '#f8fafc',
              border: '1px solid var(--pk-border)',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: 10,
              fontSize: 12.5,
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>
                FECHA Y HORA EMISIÓN
              </div>
              <div style={{ fontWeight: 700, marginTop: 2 }}>
                {invoice.issueDate || invoice.date}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>
                OPERADOR / RESPONSABLE
              </div>
              <div style={{ fontWeight: 700, marginTop: 2 }}>
                {invoice.actor || 'Operador Caja POS'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>
                ORIGEN OPERATIVO VINCULADO
              </div>
              <div style={{ fontWeight: 700, marginTop: 2, color: 'var(--pk-primary)' }}>
                {operationalRefForInvoice(invoice) || 'Venta Directa Mostrador'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>
                MEDIO DE RECAUDO
              </div>
              <div style={{ fontWeight: 700, marginTop: 2 }}>
                {invoice.paymentMethod} ({invoice.status})
              </div>
            </div>
          </div>

          <div className="pk-grid-2" style={{ gap: 8, fontSize: 13 }}>
            <div>
              <strong>Cliente:</strong> {invoice.customerName} ({invoice.customerNit})
            </div>
            <div>
              <strong>Etapa Fiscal:</strong>{' '}
              {resolveDianStage(invoice.dianStage, invoice.cufe)}
              {invoice.dianRespondedAt ? ` · ${invoice.dianRespondedAt}` : ''}
            </div>
            {invoice.plate && (
              <div>
                <strong>Placa / Técnico:</strong> {invoice.plate} —{' '}
                {invoice.mechanicName || 'N/A'}
              </div>
            )}
            {invoice.purchaseOrderRef && (
              <div>
                <strong>Orden de Compra:</strong> {invoice.purchaseOrderRef}
              </div>
            )}
            {invoice.cufe && (
              <div
                style={{
                  gridColumn: '1 / -1',
                  fontSize: 11,
                  wordBreak: 'break-all',
                  color: '#065f46',
                  fontFamily: 'monospace',
                  background: '#ecfdf5',
                  padding: '8px 10px',
                  borderRadius: 8,
                }}
              >
                <strong>CUFE ({invoice.dianStatus || 'ACEPTADA DIAN'}):</strong>{' '}
                {invoice.cufe}
              </div>
            )}
          </div>

          {linkedNotes.length > 0 && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                background: '#fffbeb',
                border: '1px solid #fde68a',
                fontSize: 12.5,
              }}
            >
              <div style={{ fontWeight: 800, color: '#92400e', marginBottom: 6 }}>
                NOTAS CRÉDITO / DÉBITO VINCULADAS ({linkedNotes.length})
              </div>
              <div className="pk-stack" style={{ gap: 6 }}>
                {linkedNotes.map((n) => (
                  <div
                    key={n.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span>
                      <strong>{n.id}</strong> (
                      {n.noteKind === 'DEBIT' ? 'Nota Débito' : 'Nota Crédito'}) ·{' '}
                      {n.issueDate} — {n.reasonDescription}
                    </span>
                    <strong>{formatCop(n.total)}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Descripción</th>
                  <th>Cant.</th>
                  <th>Precio</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((it, i) => (
                  <tr key={`${it.code}-${i}`}>
                    <td>{it.code}</td>
                    <td>{it.description}</td>
                    <td>{it.quantity}</td>
                    <td>{formatCop(it.unitPrice)}</td>
                    <td>
                      <strong>{formatCop(it.subtotal)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div>
              <strong>Total: {formatCop(invoice.total)}</strong> • Saldo CxC:{' '}
              {formatCop(invoice.pendingBalance)}
              {(invoice.creditedTotal || 0) > 0 && (
                <span style={{ color: 'var(--pk-rose)', marginLeft: 8 }}>
                  • Acreditado NC: {formatCop(invoice.creditedTotal || 0)}
                </span>
              )}
            </div>
            <div className="pk-row-actions">
              {invoice.editable && (
                <button
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  onClick={() => {
                    onClose();
                    onEditInvoice(invoice);
                  }}
                >
                  ✏️ Editar
                </button>
              )}
              <PkPrintButton
                label="🖨️ Imprimir Representación Gráfica"
                variant="primary"
                payload={buildInvoicePrintPayload(invoice, customers)}
              />
            </div>
          </div>
        </div>
      )}
    </PkModal>
  );
};
