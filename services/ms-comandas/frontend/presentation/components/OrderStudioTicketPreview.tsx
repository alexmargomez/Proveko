import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { DiningTable, DraftOrderLine, OrderChannel } from '../../domain/models';
import { channelBadgeFor } from '../../domain/rules';

interface OrderStudioTicketPreviewProps {
  channel: OrderChannel;
  selectedTable: DiningTable | null;
  customerName: string;
  deliveryAddress: string;
  pickupWindow: string;
  guests: string;
  waiter: string;
  paymentMethod: string;
  draftLines: DraftOrderLine[];
  draftSubtotal: number;
  notesEnabled: boolean;
  busy: boolean;
  onUpdateQty: (draftId: string, delta: number) => void;
  onUpdateNote: (draftId: string, note: string) => void;
  onRemoveLine: (draftId: string) => void;
  onSubmit: () => void;
}

export const OrderStudioTicketPreview: React.FC<OrderStudioTicketPreviewProps> = ({
  channel,
  selectedTable,
  customerName,
  deliveryAddress,
  pickupWindow,
  guests,
  waiter,
  paymentMethod,
  draftLines,
  draftSubtotal,
  notesEnabled,
  busy,
  onUpdateQty,
  onUpdateNote,
  onRemoveLine,
  onSubmit,
}) => {
  const badge = channelBadgeFor(channel);

  return (
    <div className="pk-ticket-card" style={{ position: 'sticky', top: 0 }}>
      <div className="pk-ticket-top">
        <div>
          <div className="pk-ticket-code">Tiquete en Construcción</div>
          <div className="pk-ticket-time">Previsualización inmediata para cocina</div>
        </div>
        <span className={`pk-ticket-channel ${badge.tone}`}>{badge.label}</span>
      </div>

      <div className="pk-ticket-subject">
        <div className="pk-ticket-title">
          {channel === 'MESA'
            ? selectedTable
              ? `${selectedTable.name} · ${selectedTable.zone}`
              : 'Selecciona una mesa'
            : customerName.trim() || 'Cliente por registrar'}
        </div>
        <div className="pk-ticket-sub">
          {channel === 'DOMICILIO'
            ? deliveryAddress.trim() || 'Dirección pendiente'
            : channel === 'PARA_LLEVAR'
            ? pickupWindow
            : `${guests || 1} personas · ${waiter || 'Mesero Turno'}`}
        </div>
      </div>

      {channel === 'MESA' && selectedTable && (selectedTable.items || []).length > 0 && (
        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: '8px 10px',
            fontSize: 12,
          }}
        >
          <div style={{ fontWeight: 800, color: '#334155', marginBottom: 4 }}>
            Consumo previo en {selectedTable.name}: {formatCop(selectedTable.total)}
          </div>
          {selectedTable.items.map((it) => (
            <div
              key={it.itemId}
              style={{ display: 'flex', justifyContent: 'space-between', color: '#64748b' }}
            >
              <span>
                {it.qty}× {it.name}
              </span>
              <span>{formatCop(it.qty * it.price)}</span>
            </div>
          ))}
        </div>
      )}

      {draftLines.length === 0 ? (
        <div className="pk-kanban-empty">
          Haz clic en &quot;+ Agregar&quot; sobre cualquier plato, bebida o servicio para armar la comanda.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {draftLines.map((line) => (
            <div
              key={line.draftId}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: 10,
                background: '#f8fafc',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <strong style={{ fontSize: 13.5, color: '#0f172a' }}>{line.name}</strong>
                <strong style={{ fontSize: 13.5, color: 'var(--pk-navy)' }}>
                  {formatCop(line.qty * line.price)}
                </strong>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: 8,
                  gap: 8,
                }}
              >
                <div className="pk-row-actions">
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    onClick={() => onUpdateQty(line.draftId, -1)}
                  >
                    −
                  </button>
                  <span style={{ fontWeight: 900, minWidth: 24, textAlign: 'center' }}>
                    {line.qty}
                  </span>
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    onClick={() => onUpdateQty(line.draftId, 1)}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className="pk-btn pk-btn-danger pk-btn-sm"
                  onClick={() => onRemoveLine(line.draftId)}
                >
                  ✕
                </button>
              </div>

              {notesEnabled && (
                <input
                  className="pk-input"
                  style={{ marginTop: 8, fontSize: 12, padding: '5px 8px', background: '#ffffff' }}
                  value={line.note}
                  onChange={(e) => onUpdateNote(line.draftId, e.target.value)}
                  placeholder="Nota de cocina para esta línea (ej: Sin cebolla)..."
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div className="pk-ticket-total-row">
        <span>TOTAL NUEVA COMANDA</span>
        <span>{formatCop(draftSubtotal)}</span>
      </div>

      <div className="pk-ticket-pay">Pago: {paymentMethod}</div>

      <button
        type="button"
        disabled={busy || draftLines.length === 0}
        className="pk-ticket-cta coral"
        onClick={onSubmit}
      >
        {busy ? 'Procesando...' : 'Confirmar y Enviar Comanda'}
      </button>
    </div>
  );
};
