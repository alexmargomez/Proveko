import React from 'react';
import { PkModal, PkPrintButton, formatCop } from '@platform/ui-sdk';
import { buildHistoryComandaPrintPayload } from '../../domain/documents';
import type { OrderHistoryRecord } from '../../domain/models';
import { formatHistoryDateTime, normalizeChannel } from '../../domain/rules';

interface HistoryDetailModalProps {
  record: OrderHistoryRecord | null;
  onClose: () => void;
  onOpenInvoiceModule?: (invoiceNumber: string) => void;
}

export const HistoryDetailModal: React.FC<HistoryDetailModalProps> = ({
  record,
  onClose,
  onOpenInvoiceModule,
}) => (
  <PkModal
    open={Boolean(record)}
    maxWidth={740}
    title={
      record
        ? `Expediente de Comanda ${record.orderCode || record.id.toUpperCase()} · ${
            record.invoiceNumber || 'Facturada'
          }`
        : 'Trazabilidad de Comanda'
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
              MESA / CANAL
            </div>
            <div style={{ fontWeight: 800, marginTop: 2 }}>
              {record.tableName} ({normalizeChannel(record.channel)})
            </div>
            <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
              {record.deliveryAddress || record.zone}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>
              MESERO RESPONSABLE
            </div>
            <div style={{ fontWeight: 700, marginTop: 2 }}>
              {record.waiter || 'Turno General'}
            </div>
            {record.guests ? (
              <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                {record.guests} comensal(es)
              </div>
            ) : null}
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>
              CLIENTE ATENDIDO
            </div>
            <div style={{ fontWeight: 700, marginTop: 2 }}>
              {record.customerName || 'Consumidor Salón'}
            </div>
            {record.customerPhone && (
              <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                Tel: {record.customerPhone}
              </div>
            )}
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>
              FACTURA POS ASOCIADA
            </div>
            <div style={{ marginTop: 4 }}>
              <span className="pk-badge pk-badge-emerald">
                {record.invoiceNumber || 'FACTURADA'}
              </span>
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '12px 14px',
            borderRadius: 12,
            border: '1px solid #dbeafe',
            background: '#eff6ff',
          }}
        >
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 800,
              color: '#1e40af',
              marginBottom: 8,
              letterSpacing: '0.03em',
            }}
          >
            LÍNEA DE TIEMPO Y AUDITORÍA OPERATIVA
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 10,
              fontSize: 12.5,
            }}
          >
            <div>
              <span style={{ fontWeight: 700, color: '#1e3a8a' }}>1. Apertura de Orden:</span>
              <div style={{ color: '#334155' }}>{formatHistoryDateTime(record.openedAt)}</div>
            </div>
            <div>
              <span style={{ fontWeight: 700, color: '#1e3a8a' }}>2. Atención y Cocina:</span>
              <div style={{ color: '#334155' }}>
                {(record.items || []).length} línea(s) · {record.waiter || 'Turno'}
              </div>
            </div>
            <div>
              <span style={{ fontWeight: 700, color: '#1e3a8a' }}>3. Liquidación POS:</span>
              <div style={{ color: '#047857', fontWeight: 700 }}>
                {formatHistoryDateTime(record.closedAt)} ({record.invoiceNumber})
              </div>
            </div>
          </div>
        </div>

        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Plato / Servicio</th>
                <th>Notas de Cocina</th>
                <th>Cant.</th>
                <th>Vr. Unitario</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {(record.items || []).map((it) => (
                <tr key={it.itemId}>
                  <td style={{ fontWeight: 700 }}>{it.name}</td>
                  <td style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                    {it.note || 'Estándar'}
                  </td>
                  <td>{it.qty}</td>
                  <td>{formatCop(it.price)}</td>
                  <td style={{ fontWeight: 700 }}>{formatCop(it.qty * it.price)}</td>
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
          <span style={{ fontSize: 13, fontWeight: 700 }}>TOTAL LIQUIDADO EN CAJA</span>
          <span style={{ fontSize: 18, fontWeight: 800 }}>{formatCop(record.total)}</span>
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
            label="Imprimir Comprobante"
            payload={buildHistoryComandaPrintPayload(record)}
          />
          <div className="pk-row-actions">
            {onOpenInvoiceModule && record.invoiceNumber && (
              <button
                type="button"
                className="pk-btn pk-btn-outline"
                onClick={() => {
                  const inv = record.invoiceNumber;
                  onClose();
                  onOpenInvoiceModule(inv);
                }}
              >
                Ir a Factura {record.invoiceNumber}
              </button>
            )}
            <button type="button" className="pk-btn pk-btn-primary" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
      </div>
    )}
  </PkModal>
);
