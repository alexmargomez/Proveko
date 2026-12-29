import React from 'react';
import { PkPrintButton, PkProcessNodes, formatCop } from '@platform/ui-sdk';
import type { CustomerOption, InvoiceRecord } from '../../domain/models';
import {
  buildFourStageNodes,
  buildInvoicePrintPayload,
  operationalRefForInvoice,
  resolveDianStage,
} from '../../domain/rules';

export interface CommercialInvoicesTableProps {
  invoices: InvoiceRecord[];
  customers: CustomerOption[];
  nextInvoiceNumber: string;
  busy: boolean;
  hasDianModule: boolean;
  hasNotasModule: boolean;
  hasClientes: boolean;
  onConfirmDraft: (invoiceId: string) => void;
  onSendInvoiceToDian: (invoiceId: string) => void;
  onEditInvoice: (inv: InvoiceRecord) => void;
  onOpenNoteForInvoice: (invoiceId: string) => void;
  onViewInvoice: (inv: InvoiceRecord) => void;
  onNavigateToReceivables: () => void;
}

export const CommercialInvoicesTable: React.FC<CommercialInvoicesTableProps> = ({
  invoices,
  customers,
  nextInvoiceNumber,
  busy,
  hasDianModule,
  hasNotasModule,
  hasClientes,
  onConfirmDraft,
  onSendInvoiceToDian,
  onEditInvoice,
  onOpenNoteForInvoice,
  onViewInvoice,
  onNavigateToReceivables,
}) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">
        📋 Listado General de Facturas Comerciales ({invoices.length})
      </div>
      <span className="pk-badge pk-badge-blue">
        Próxima Oficial: {nextInvoiceNumber}
      </span>
    </div>
    <div className="pk-card-body">
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Documento</th>
              <th>Adquiriente / NIT</th>
              <th>Progreso 4 Etapas</th>
              <th>Total / Saldo CxC</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => {
              const st = resolveDianStage(inv.dianStage, inv.cufe);
              const isDraft = inv.docStatus === 'BORRADOR';
              const isAnulada = inv.docStatus === 'ANULADA_NC';
              const isEditable =
                inv.editable ?? (!isAnulada && st !== 'ENVIADA' && st !== 'ACEPTADA');
              const opRef = operationalRefForInvoice(inv);
              return (
                <tr key={inv.id}>
                  <td>
                    <strong>{inv.id}</strong>
                    <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                      {inv.issueDate || inv.date}
                      {opRef ? ` · ${opRef}` : ''}
                    </div>
                  </td>
                  <td>
                    <strong>{inv.customerName}</strong>
                    <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>
                      {inv.customerNit}
                    </div>
                  </td>
                  <td style={{ minWidth: 250 }}>
                    <PkProcessNodes
                      compact
                      steps={buildFourStageNodes(inv.docStatus, inv.dianStage, inv.cufe)}
                    />
                  </td>
                  <td>
                    <strong>{formatCop(inv.total)}</strong>
                    {inv.pendingBalance > 0 && !isDraft && (
                      <div style={{ fontSize: 11, color: 'var(--pk-amber)', fontWeight: 700 }}>
                        CxC: {formatCop(inv.pendingBalance)}
                      </div>
                    )}
                  </td>
                  <td>
                    <span
                      className={`pk-badge ${
                        isAnulada
                          ? 'pk-badge-rose'
                          : isDraft || inv.pendingBalance > 0
                          ? 'pk-badge-amber'
                          : 'pk-badge-emerald'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td>
                    <div className="pk-row-actions">
                      {isDraft && (
                        <button
                          type="button"
                          className="pk-btn pk-btn-emerald pk-btn-sm"
                          disabled={busy}
                          onClick={() => onConfirmDraft(inv.id)}
                        >
                          ✅ Confirmar
                        </button>
                      )}
                      {!isDraft && !isAnulada && st === 'SIN_ENVIAR' && hasDianModule && (
                        <button
                          type="button"
                          className="pk-btn pk-btn-primary pk-btn-sm"
                          disabled={busy}
                          onClick={() => onSendInvoiceToDian(inv.id)}
                        >
                          🚀 Enviar DIAN
                        </button>
                      )}
                      {isEditable && (
                        <button
                          type="button"
                          className="pk-btn pk-btn-outline pk-btn-sm"
                          onClick={() => onEditInvoice(inv)}
                        >
                          ✏️ Editar
                        </button>
                      )}
                      {st === 'ACEPTADA' && !isAnulada && hasNotasModule && (
                        <button
                          type="button"
                          className="pk-btn pk-btn-amber pk-btn-sm"
                          onClick={() => onOpenNoteForInvoice(inv.id)}
                        >
                          ↩️ Nota Crédito / Débito
                        </button>
                      )}
                      <button
                        type="button"
                        className="pk-btn pk-btn-outline pk-btn-sm"
                        onClick={() => onViewInvoice(inv)}
                      >
                        👁️ Ver
                      </button>
                      <PkPrintButton
                        label="🖨️ Imprimir"
                        variant="primary"
                        payload={buildInvoicePrintPayload(inv, customers)}
                      />
                      {inv.pendingBalance > 0 && !isDraft && hasClientes && (
                        <button
                          type="button"
                          className="pk-btn pk-btn-outline pk-btn-sm"
                          onClick={onNavigateToReceivables}
                        >
                          💳 Abonar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {invoices.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}
                >
                  No se encontraron facturas para los filtros actuales.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
