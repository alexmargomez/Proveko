import React from 'react';
import { FeatureGate, formatCop, PkProgressBar, PkTicketCard } from '@platform/ui-sdk';
import { Product } from '../../domain/models';
import { computeProductStockView } from '../../domain/rules';

interface ProductsListProps {
  products: readonly Product[];
  busy: boolean;
  onDelta: (product: Product, delta: number) => void;
  onRestock: (product: Product) => void;
  onTransfer: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export const ProductsTableView: React.FC<ProductsListProps> = ({
  products,
  busy,
  onDelta,
  onRestock,
  onTransfer,
  onDelete,
}) => (
  <div className="pk-card-body">
    <div className="pk-table-wrap">
      <table className="pk-table">
        <thead>
          <tr>
            <th>SKU</th>
            <th>Producto</th>
            <th>Bodega</th>
            <th className="num">Stock</th>
            <th className="num">Costo Prom.</th>
            <th className="num">Precio Venta</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const isLow = p.stock <= p.minStock;
            return (
              <tr key={p.id}>
                <td>
                  <strong>{p.code}</strong>
                </td>
                <td>
                  <div style={{ fontWeight: 700 }}>{p.name}</div>
                  <small style={{ opacity: 0.75 }}>
                    {p.category}
                    {p.lotCode ? ` · Lote ${p.lotCode}` : ''}
                  </small>
                </td>
                <td>{p.warehouseName}</td>
                <td className="num">
                  <strong>{p.stock}</strong>
                  {isLow && (
                    <FeatureGate module="productos_stock" feature="alerta_stock_minimo">
                      <span className="pk-badge pk-badge-amber" style={{ marginLeft: 8 }}>
                        Bajo Mínimo ({p.minStock})
                      </span>
                    </FeatureGate>
                  )}
                </td>
                <td className="num">{formatCop(p.costPrice)}</td>
                <td className="num">{formatCop(p.salePrice)}</td>
                <td>
                  <div className="pk-row-actions">
                    <button
                      type="button"
                      className="pk-btn pk-btn-outline pk-btn-sm"
                      disabled={busy || p.stock <= 0}
                      onClick={() => onDelta(p, -1)}
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      className="pk-btn pk-btn-outline pk-btn-sm"
                      disabled={busy}
                      onClick={() => onDelta(p, 1)}
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      className="pk-btn pk-btn-outline pk-btn-sm"
                      onClick={() => onRestock(p)}
                    >
                      Surtir
                    </button>
                    <button
                      type="button"
                      className="pk-btn pk-btn-outline pk-btn-sm"
                      onClick={() => onTransfer(p)}
                    >
                      Trasladar
                    </button>
                    <button
                      type="button"
                      className="pk-btn pk-btn-danger pk-btn-sm"
                      onClick={() => onDelete(p)}
                    >
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
          {products.length === 0 && (
            <tr>
              <td colSpan={7} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                No se encontraron referencias para el filtro seleccionado.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);

export const ProductsBoardView: React.FC<ProductsListProps> = ({
  products,
  busy,
  onDelta,
  onRestock,
  onTransfer,
  onDelete,
}) => {
  if (products.length === 0) {
    return (
      <div className="pk-kanban-empty">
        No existen productos que coincidan con el estado de existencias o búsqueda actual.
      </div>
    );
  }

  return (
    <div className="pk-cards-showcase">
      {products.map((p) => {
        const { isOut, isLow, stockPct, barTone } = computeProductStockView(p);

        return (
          <PkTicketCard
            key={p.id}
            code={p.code}
            timeAgo={
              p.lotCode
                ? `Lote ${p.lotCode}${p.expiryDate ? ` · Vence ${p.expiryDate}` : ''}`
                : `IVA ${p.taxPct}%`
            }
            channelBadge={{
              label: `${p.category || 'General'} · ${p.warehouseName || 'Bodega'}`,
              tone: isOut ? 'coral' : isLow ? 'amber' : 'blue',
            }}
            title={p.name}
            subtitle={
              p.supplierName
                ? `Proveedor habitual: ${p.supplierName}`
                : `Costo promedio: ${formatCop(p.costPrice)}`
            }
            items={[
              { name: 'Costo Unitario Promedio', amount: formatCop(p.costPrice) },
              {
                name: 'Capital en Existencias',
                amount: formatCop(Math.max(0, p.stock) * p.costPrice),
              },
            ]}
            extraBody={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <PkProgressBar
                  label="Stock actual vs Mínimo"
                  valueLabel={`${p.stock} uds / Mín ${p.minStock}`}
                  pct={stockPct}
                  tone={barTone}
                />
                {(isLow || isOut) && (
                  <FeatureGate module="productos_stock" feature="alerta_stock_minimo">
                    <span
                      className={`pk-badge ${isOut ? 'pk-badge-rose' : 'pk-badge-amber'}`}
                      style={{ alignSelf: 'flex-start' }}
                    >
                      {isOut
                        ? 'Sin existencias disponibles'
                        : `Punto de reorden alcanzado (${p.minStock} uds)`}
                    </span>
                  </FeatureGate>
                )}
              </div>
            }
            totalLabel="PRECIO VENTA"
            totalValue={formatCop(p.salePrice)}
            statusPill={{
              label: isOut ? 'Agotado' : isLow ? 'Alerta Reorden' : 'Stock Óptimo',
              tone: isOut ? 'rose' : isLow ? 'amber' : 'emerald',
            }}
            primaryAction={{
              label: '+ Entrada Stock',
              tone: isOut ? 'coral' : isLow ? 'amber' : 'emerald',
              onClick: () => onRestock(p),
              disabled: busy,
            }}
            secondaryActions={
              <>
                <div className="pk-row-actions">
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    onClick={() => onTransfer(p)}
                    disabled={busy}
                  >
                    ⇄ Traslado Bodega
                  </button>
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    disabled={busy || p.stock <= 0}
                    onClick={() => onDelta(p, -1)}
                  >
                    -1
                  </button>
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    disabled={busy}
                    onClick={() => onDelta(p, 1)}
                  >
                    +1
                  </button>
                </div>
                <button
                  type="button"
                  className="pk-btn pk-btn-danger pk-btn-sm"
                  onClick={() => onDelete(p)}
                  disabled={busy}
                >
                  Eliminar
                </button>
              </>
            }
          />
        );
      })}
    </div>
  );
};
