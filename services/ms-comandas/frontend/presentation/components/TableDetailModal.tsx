import React from 'react';
import { PkModal, PkPrintButton, PkProcessNodes, formatCop } from '@platform/ui-sdk';
import { buildComandaPrintPayload } from '../../domain/documents';
import type { DiningTable, OrderChannel, OrderItem, OrderStage } from '../../domain/models';
import { buildOrderProcessSteps, resolveChannel, resolveStage } from '../../domain/rules';

interface TableDetailModalProps {
  table: DiningTable | null;
  busy: boolean;
  canManageOrders: boolean;
  onClose: () => void;
  onStageChange: (tbl: DiningTable, nextStage: OrderStage) => void;
  onOpenOrderStudio: (preset: { channel: OrderChannel; table: DiningTable }) => void;
  onRequestRemoveItem: (payload: { table: DiningTable; item: OrderItem }) => void;
  onPassToPos: (tbl: DiningTable) => void;
}

export const TableDetailModal: React.FC<TableDetailModalProps> = ({
  table,
  busy,
  canManageOrders,
  onClose,
  onStageChange,
  onOpenOrderStudio,
  onRequestRemoveItem,
  onPassToPos,
}) => (
  <PkModal
    open={Boolean(table)}
    maxWidth={720}
    title={
      table
        ? `${table.name}${table.orderCode ? ` · Comanda ${table.orderCode}` : ''}`
        : 'Detalle de Cuenta'
    }
    onClose={onClose}
  >
    {table && (
      <div className="pk-stack" style={{ gap: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            padding: '12px 14px',
            borderRadius: 12,
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>
              {resolveChannel(table) === 'MESA'
                ? `${table.zone} · Mesero: ${table.waiter || 'Turno General'}`
                : `${table.customerName || table.name} · ${table.deliveryAddress || table.zone}`}
            </div>
            <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
              {resolveChannel(table) === 'MESA'
                ? `Capacidad: ${table.guests && table.guests > 0 ? table.guests : 4} puestos${
                    table.customerName ? ` · Titular: ${table.customerName}` : ''
                  }`
                : `Medio estimado: ${table.paymentHint || 'Caja POS'}`}
            </div>
          </div>

          {resolveStage(table) !== 'LIBRE' && (
            <PkProcessNodes
              compact
              steps={buildOrderProcessSteps(resolveStage(table), (next) =>
                onStageChange(table, next)
              )}
            />
          )}
        </div>

        {(table.items || []).length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '28px 18px',
              borderRadius: 12,
              border: '1px dashed #cbd5e1',
              color: 'var(--pk-muted)',
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 600, color: '#334155', marginBottom: 6 }}>
              Esta mesa está disponible y sin consumos activos
            </div>
            <div style={{ fontSize: 12.5, marginBottom: 16 }}>
              Abre una comanda para registrar platos, bebidas o servicios gastronómicos.
            </div>
            {canManageOrders && (
              <button
                type="button"
                className="pk-btn pk-btn-primary"
                onClick={() => onOpenOrderStudio({ channel: 'MESA', table })}
              >
                + Abrir Comanda y Agregar Platos
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Plato / Bebida / Servicio</th>
                    <th>Cant.</th>
                    <th>Precio Unit.</th>
                    <th>Subtotal</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {table.items.map((it) => (
                    <tr key={it.itemId}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{it.name}</div>
                        {it.note && (
                          <div
                            style={{
                              fontSize: 11.5,
                              color: 'var(--pk-amber)',
                              fontWeight: 600,
                            }}
                          >
                            Nota: {it.note}
                          </div>
                        )}
                      </td>
                      <td>{it.qty}</td>
                      <td>{formatCop(it.price)}</td>
                      <td style={{ fontWeight: 800 }}>{formatCop(it.qty * it.price)}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="pk-btn pk-btn-danger pk-btn-sm"
                          disabled={busy}
                          title="Retirar línea de la cuenta"
                          onClick={() => onRequestRemoveItem({ table, item: it })}
                        >
                          ✕
                        </button>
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
                padding: '12px 16px',
                borderRadius: 12,
                background: '#0f172a',
                color: '#ffffff',
              }}
            >
              <span style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '0.04em' }}>
                TOTAL CUENTA ACUMULADA ({table.items.length} LÍNEAS)
              </span>
              <strong style={{ fontSize: 18 }}>{formatCop(table.total)}</strong>
            </div>

            <div
              className="pk-row-actions"
              style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}
            >
              <div className="pk-row-actions">
                {resolveChannel(table) === 'MESA' && canManageOrders && (
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline"
                    onClick={() => onOpenOrderStudio({ channel: 'MESA', table })}
                  >
                    + Agregar Platos
                  </button>
                )}
                <PkPrintButton
                  label="Precuenta 80mm"
                  payload={buildComandaPrintPayload(table, false)}
                />
              </div>

              {canManageOrders && (
                <button
                  type="button"
                  className="pk-btn pk-btn-emerald"
                  disabled={busy}
                  onClick={() => onPassToPos(table)}
                >
                  Pasar a Factura POS
                </button>
              )}
            </div>
          </>
        )}
      </div>
    )}
  </PkModal>
);
