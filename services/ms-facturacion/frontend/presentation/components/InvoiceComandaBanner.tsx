import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { ComandaOrderOption } from '../../domain/models';

export interface InvoiceComandaBannerProps {
  linkedTableId: string;
  openComandaOrdersCount: number;
  selectedComandaOrder: ComandaOrderOption | null;
  onOpenComandaDialog: () => void;
  onClearTable: () => void;
}

export const InvoiceComandaBanner: React.FC<InvoiceComandaBannerProps> = ({
  linkedTableId,
  openComandaOrdersCount,
  selectedComandaOrder,
  onOpenComandaDialog,
  onClearTable,
}) => (
  <div
    style={{
      marginTop: 18,
      padding: '16px 18px',
      borderRadius: 12,
      border: '1px solid #fcd34d',
      background: '#fffbeb',
    }}
  >
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 12,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <strong style={{ fontSize: 13.5, color: '#92400e', display: 'block' }}>
          🍽️ Orden / Cuenta Gastronómica Asociada
        </strong>
        {linkedTableId ? (
          <div style={{ marginTop: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="pk-badge pk-badge-emerald">✓ Orden Seleccionada</span>
              <strong style={{ fontSize: 14.5, color: '#0f172a' }}>
                {selectedComandaOrder
                  ? `${selectedComandaOrder.name}${
                      selectedComandaOrder.orderCode
                        ? ` (${selectedComandaOrder.orderCode})`
                        : ''
                    }`
                  : linkedTableId}
              </strong>
              {selectedComandaOrder?.customerName && (
                <span style={{ fontSize: 13, color: '#475569' }}>
                  • {selectedComandaOrder.customerName}
                </span>
              )}
              {selectedComandaOrder && (
                <span className="pk-badge pk-badge-amber">
                  {selectedComandaOrder.items.length} servicio(s) •{' '}
                  {formatCop(selectedComandaOrder.total)}
                </span>
              )}
            </div>
            <div style={{ fontSize: 12, color: '#b45309', marginTop: 4 }}>
              La mesa o pedido se liberará automáticamente al confirmar la factura en firme.
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 12.5, color: '#92400e', marginTop: 4 }}>
            Selecciona una orden activa desde el diálogo para cargar automáticamente sus
            platos y servicios en la factura.
          </div>
        )}
      </div>

      <div className="pk-row-actions">
        <button
          type="button"
          className={
            linkedTableId ? 'pk-btn pk-btn-outline pk-btn-sm' : 'pk-btn pk-btn-amber-brand'
          }
          onClick={onOpenComandaDialog}
        >
          {linkedTableId
            ? '🔄 Cambiar Orden'
            : `🍽️ Seleccionar Orden Activa (${openComandaOrdersCount})`}
        </button>
        {linkedTableId && (
          <button
            type="button"
            className="pk-btn pk-btn-outline pk-btn-sm"
            onClick={onClearTable}
          >
            ✕ Quitar Orden
          </button>
        )}
      </div>
    </div>
  </div>
);
