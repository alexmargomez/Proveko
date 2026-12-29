import React from 'react';
import { PkPrintButton, PkProcessNodes, formatCop } from '@platform/ui-sdk';
import type {
  AdjustmentNoteRecord,
  DocumentKindKey,
  InvoiceRecord,
  UnifiedFiscalDocument,
} from '../../domain/models';
import { buildDianTwoStepNodes } from '../../domain/rules';

export interface DianDocumentsTableProps {
  docs: UnifiedFiscalDocument[];
  busy: boolean;
  onSendToDian: (kind: DocumentKindKey, id: string) => void;
  onAcceptDian: (kind: DocumentKindKey, id: string) => void;
  onOpenReject: (doc: UnifiedFiscalDocument) => void;
  onEditDoc: (doc: UnifiedFiscalDocument) => void;
  onOpenNoteFromInvoice?: (inv: InvoiceRecord) => void;
  buildPrintPayload: (inv: InvoiceRecord) => Record<string, unknown>;
  buildNotePrintPayload?: (note: AdjustmentNoteRecord) => Record<string, unknown>;
}

function renderDocKindBadge(kind: DocumentKindKey) {
  if (kind === 'CREDIT_NOTE') return { label: 'Nota Crédito NC', tone: 'amber' };
  if (kind === 'DEBIT_NOTE') return { label: 'Nota Débito ND', tone: 'blue' };
  return { label: 'Factura FEVP', tone: 'blue' };
}

export const DianDocumentsTable: React.FC<DianDocumentsTableProps> = ({
  docs,
  busy,
  onSendToDian,
  onAcceptDian,
  onOpenReject,
  onEditDoc,
  onOpenNoteFromInvoice,
  buildPrintPayload,
  buildNotePrintPayload,
}) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">
        📋 Documentos Electrónicos y Estado de Transmisión DIAN
      </div>
      <span className="pk-badge pk-badge-blue">{docs.length} documentos</span>
    </div>
    <div className="pk-card-body">
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Documento</th>
              <th>Adquiriente / NIT</th>
              <th>Total / IVA</th>
              <th>Flujo DIAN (2 Pasos)</th>
              <th>TrackID / CUFE · CUDE</th>
              <th>Acciones Fiscales</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((doc) => {
              const kindBadge = renderDocKindBadge(doc.documentKind);
              return (
                <tr key={doc.key}>
                  <td>
                    <strong>{doc.id}</strong>
                    <div style={{ marginTop: 4 }}>
                      <span className={`pk-badge pk-badge-${kindBadge.tone}`}>
                        {kindBadge.label}
                      </span>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--pk-muted)', marginTop: 2 }}>
                      {doc.issueDate}
                    </div>
                  </td>
                  <td>
                    <strong>{doc.customerName}</strong>
                    <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>
                      NIT: {doc.customerNit}
                    </div>
                    {doc.referencedId && (
                      <div style={{ fontSize: 11, color: 'var(--pk-primary)' }}>
                        Ref: {doc.referencedId}
                      </div>
                    )}
                  </td>
                  <td>
                    <strong>{formatCop(doc.total)}</strong>
                    <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                      IVA: {formatCop(doc.taxTotal)}
                    </div>
                  </td>
                  <td style={{ minWidth: 230 }}>
                    <PkProcessNodes
                      compact
                      steps={buildDianTwoStepNodes(
                        doc.dianStage,
                        doc.trackId,
                        doc.rejectionCode,
                        doc.hashType
                      )}
                    />
                  </td>
                  <td style={{ maxWidth: 230 }}>
                    {doc.dianStage === 'ACEPTADA' ? (
                      <code
                        style={{
                          display: 'block',
                          fontSize: 10.5,
                          color: '#065f46',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                        title={doc.hashValue}
                      >
                        {doc.hashType}: {doc.hashValue}
                      </code>
                    ) : doc.dianStage === 'RECHAZADA' ? (
                      <div style={{ fontSize: 11.5, color: 'var(--pk-rose)' }}>
                        <strong>{doc.rejectionCode}:</strong> {doc.rejectionMessage}
                      </div>
                    ) : doc.trackId ? (
                      <span className="pk-badge pk-badge-blue">{doc.trackId}</span>
                    ) : (
                      <span style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>
                        Sin transmitir
                      </span>
                    )}
                  </td>
                  <td>
                    <div className="pk-row-actions">
                      {doc.dianStage === 'SIN_ENVIAR' && (
                        <button
                          type="button"
                          className="pk-btn pk-btn-primary pk-btn-sm"
                          disabled={busy}
                          onClick={() => onSendToDian(doc.documentKind, doc.id)}
                        >
                          🚀 Enviar DIAN
                        </button>
                      )}
                      {doc.dianStage === 'ENVIADA' && (
                        <>
                          <button
                            type="button"
                            className="pk-btn pk-btn-emerald pk-btn-sm"
                            disabled={busy}
                            onClick={() => onAcceptDian(doc.documentKind, doc.id)}
                          >
                            ✅ Aceptar
                          </button>
                          <button
                            type="button"
                            className="pk-btn pk-btn-danger pk-btn-sm"
                            disabled={busy}
                            onClick={() => onOpenReject(doc)}
                          >
                            ⚠️ Rechazar
                          </button>
                        </>
                      )}
                      {doc.dianStage === 'RECHAZADA' && (
                        <>
                          <button
                            type="button"
                            className="pk-btn pk-btn-amber pk-btn-sm"
                            onClick={() => onEditDoc(doc)}
                          >
                            ✏️ Corregir
                          </button>
                          <button
                            type="button"
                            className="pk-btn pk-btn-primary pk-btn-sm"
                            disabled={busy}
                            onClick={() => onSendToDian(doc.documentKind, doc.id)}
                          >
                            🚀 Reenviar
                          </button>
                        </>
                      )}
                      {doc.dianStage === 'ACEPTADA' &&
                        doc.rawInvoice &&
                        doc.rawInvoice.docStatus !== 'ANULADA_NC' &&
                        onOpenNoteFromInvoice && (
                          <button
                            type="button"
                            className="pk-btn pk-btn-outline pk-btn-sm"
                            onClick={() => onOpenNoteFromInvoice(doc.rawInvoice!)}
                          >
                            ↩️ Nota
                          </button>
                        )}
                      {doc.rawInvoice && (
                        <PkPrintButton
                          label="🖨️ PDF"
                          payload={buildPrintPayload(doc.rawInvoice)}
                        />
                      )}
                      {doc.rawNote && buildNotePrintPayload && (
                        <PkPrintButton
                          label="🖨️ PDF"
                          payload={buildNotePrintPayload(doc.rawNote)}
                        />
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {docs.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}
                >
                  No se encontraron documentos fiscales para el filtro seleccionado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
