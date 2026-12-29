import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { InvoiceItemRecord } from '../../domain/models';
import type { ItemDialogMode } from '../hooks/useInvoiceStudioState';

export interface InvoiceStudioLinesSectionProps {
  cart: InvoiceItemRecord[];
  hasInventario: boolean;
  onOpenItemDialog: (mode: ItemDialogMode) => void;
  onUpdateCartItem: (index: number, patch: Partial<InvoiceItemRecord>) => void;
}

export const InvoiceStudioLinesSection: React.FC<InvoiceStudioLinesSectionProps> = ({
  cart,
  hasInventario,
  onOpenItemDialog,
  onUpdateCartItem,
}) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">
        🛒 2. Productos y Servicios de la Factura ({cart.length})
      </div>
      <div className="pk-row-actions">
        {hasInventario && (
          <button
            type="button"
            className="pk-btn pk-btn-primary"
            onClick={() => onOpenItemDialog('PRODUCTO')}
          >
            📦 + Seleccionar Producto
          </button>
        )}
        <button
          type="button"
          className={hasInventario ? 'pk-btn pk-btn-outline' : 'pk-btn pk-btn-primary'}
          onClick={() => onOpenItemDialog('SERVICIO')}
        >
          🛠️ + Agregar Servicio o Concepto
        </button>
      </div>
    </div>
    <div className="pk-card-body">
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Descripción del Producto o Servicio</th>
              <th>Tipo</th>
              <th>IVA / Imp.</th>
              <th style={{ width: 150 }}>Cantidad</th>
              <th style={{ width: 150 }}>Vr. Unitario</th>
              <th style={{ width: 150 }}>Subtotal</th>
              <th style={{ width: 70 }}></th>
            </tr>
          </thead>
          <tbody>
            {cart.map((item, idx) => {
              const lockedCatalogPrice = Boolean(item.productId) && hasInventario;
              return (
                <tr key={`${item.code}-${idx}`}>
                  <td>
                    <span className="pk-badge pk-badge-slate">{item.code}</span>
                  </td>
                  <td>
                    <strong style={{ fontSize: 13.5 }}>{item.description}</strong>
                  </td>
                  <td>
                    <span
                      className={`pk-badge ${
                        item.itemType === 'PRODUCTO' ? 'pk-badge-blue' : 'pk-badge-emerald'
                      }`}
                    >
                      {item.itemType === 'PRODUCTO' ? 'Producto' : 'Servicio'}
                    </span>
                  </td>
                  <td>{item.taxPct}%</td>
                  <td>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        className="pk-btn pk-btn-outline pk-btn-sm"
                        style={{ padding: '4px 9px', minHeight: 32 }}
                        onClick={() =>
                          onUpdateCartItem(idx, { quantity: Math.max(0, item.quantity - 1) })
                        }
                      >
                        −
                      </button>
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          onUpdateCartItem(idx, { quantity: Number(e.target.value || 1) })
                        }
                        style={{
                          width: 64,
                          textAlign: 'center',
                          padding: '6px 8px',
                          borderRadius: 8,
                          border: '1px solid var(--pk-border-strong)',
                        }}
                      />
                      <button
                        type="button"
                        className="pk-btn pk-btn-outline pk-btn-sm"
                        style={{ padding: '4px 9px', minHeight: 32 }}
                        onClick={() =>
                          onUpdateCartItem(idx, { quantity: item.quantity + 1 })
                        }
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td>
                    <input
                      type="number"
                      min={1}
                      value={item.unitPrice}
                      readOnly={lockedCatalogPrice}
                      onChange={(e) =>
                        onUpdateCartItem(idx, { unitPrice: Number(e.target.value || 0) })
                      }
                      style={{
                        width: 128,
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: '1px solid var(--pk-border-strong)',
                        background: lockedCatalogPrice ? '#f1f5f9' : undefined,
                      }}
                    />
                  </td>
                  <td>
                    <strong style={{ fontSize: 14 }}>
                      {formatCop(item.quantity * item.unitPrice)}
                    </strong>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="pk-btn pk-btn-danger pk-btn-sm"
                      onClick={() => onUpdateCartItem(idx, { quantity: 0 })}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              );
            })}
            {cart.length === 0 && (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '36px 20px' }}>
                  <div
                    style={{
                      fontSize: 14,
                      fontWeight: 700,
                      color: 'var(--pk-navy)',
                      marginBottom: 6,
                    }}
                  >
                    Aún no has agregado productos ni servicios a esta factura
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--pk-muted)', marginBottom: 16 }}>
                    Usa los botones para abrir el selector de catálogo o registrar un servicio
                    personalizado.
                  </div>
                  <div
                    style={{
                      display: 'inline-flex',
                      gap: 10,
                      flexWrap: 'wrap',
                      justifyContent: 'center',
                    }}
                  >
                    {hasInventario && (
                      <button
                        type="button"
                        className="pk-btn pk-btn-primary"
                        onClick={() => onOpenItemDialog('PRODUCTO')}
                      >
                        📦 + Seleccionar Producto del Catálogo
                      </button>
                    )}
                    <button
                      type="button"
                      className="pk-btn pk-btn-outline"
                      onClick={() => onOpenItemDialog('SERVICIO')}
                    >
                      🛠️ + Agregar Servicio o Concepto
                    </button>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
