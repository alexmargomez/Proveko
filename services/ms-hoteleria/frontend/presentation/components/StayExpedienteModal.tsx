import React from 'react';
import { PkModal, PkPrintButton, formatCop } from '@platform/ui-sdk';
import { buildStayHistoryPrintPayload } from '../../domain/documents';
import type { StayHistoryRecord } from '../../domain/models';
import { formatStayDateTime } from '../../domain/rules';

export interface StayExpedienteModalProps {
  readonly record: StayHistoryRecord | null;
  readonly onClose: () => void;
}

export const StayExpedienteModal: React.FC<StayExpedienteModalProps> = ({ record, onClose }) => {
  return (
    <PkModal
      open={Boolean(record)}
      maxWidth={720}
      title={
        record
          ? `Expediente de Estadía ${record.checkInCode} · ${record.roomNumber}`
          : 'Expediente de Estadía'
      }
      onClose={onClose}
    >
      {record && (
        <div className="pk-stack" style={{ gap: 16 }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
              gap: 12,
              padding: 14,
              borderRadius: 12,
              background: '#f8fafc',
              border: '1px solid var(--pk-border)',
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>
                HABITACIÓN Y PISO
              </div>
              <div style={{ fontWeight: 800, marginTop: 2 }}>{record.roomNumber}</div>
              <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                {record.roomType} · {record.floor}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>
                HUÉSPED TITULAR
              </div>
              <div style={{ fontWeight: 700, marginTop: 2 }}>
                {record.guestName || 'Huésped Registrado'}
              </div>
              {record.guestDoc && (
                <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                  Doc/NIT: {record.guestDoc}
                </div>
              )}
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>
                CICLO DE ESTADÍA
              </div>
              <div style={{ fontWeight: 700, marginTop: 2 }}>Ingreso: {record.checkInDate}</div>
              <div style={{ fontSize: 12, color: '#047857', fontWeight: 700 }}>
                Salida: {formatStayDateTime(record.checkOutAt)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>
                FACTURA POS
              </div>
              <div style={{ marginTop: 4 }}>
                <span className="pk-badge pk-badge-emerald">
                  {record.invoiceNumber || 'FACTURADO'}
                </span>
              </div>
            </div>
          </div>

          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Concepto</th>
                  <th>Detalle / Fecha</th>
                  <th>Cant.</th>
                  <th>Vr. Unitario</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ fontWeight: 700 }}>Alojamiento {record.roomNumber}</td>
                  <td style={{ fontSize: 12, color: 'var(--pk-muted)' }}>{record.roomType}</td>
                  <td>{record.nights}</td>
                  <td>{formatCop(record.nightlyRate)}</td>
                  <td style={{ fontWeight: 700 }}>{formatCop(record.lodgingTotal)}</td>
                </tr>
                {(record.charges || []).map((ch) => (
                  <tr key={ch.id}>
                    <td style={{ fontWeight: 700 }}>{ch.concept}</td>
                    <td style={{ fontSize: 12, color: 'var(--pk-muted)' }}>{ch.date}</td>
                    <td>1</td>
                    <td>{formatCop(ch.amount)}</td>
                    <td style={{ fontWeight: 700 }}>{formatCop(ch.amount)}</td>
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
              padding: '12px 16px',
              borderRadius: 10,
              background: '#0f172a',
              color: '#ffffff',
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700 }}>TOTAL LIQUIDADO CHECK-OUT</span>
            <span style={{ fontSize: 18, fontWeight: 800 }}>{formatCop(record.grandTotal)}</span>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
              paddingTop: 8,
              borderTop: '1px solid var(--pk-border)',
            }}
          >
            <PkPrintButton
              label="Imprimir Folio"
              payload={buildStayHistoryPrintPayload(record)}
            />
            <button type="button" className="pk-btn pk-btn-primary" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
      )}
    </PkModal>
  );
};
