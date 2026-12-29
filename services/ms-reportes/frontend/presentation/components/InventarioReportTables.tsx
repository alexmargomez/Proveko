import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { RemoteKardexMovement, RemoteProduct } from '../../domain/models';
import { formatDateTimeLabel } from '../../domain/rules';

export interface InventarioReportTablesProps {
  subTab: 'valorizado' | 'kardex';
  products: RemoteProduct[];
  kardex: RemoteKardexMovement[];
}

export const InventarioReportTables: React.FC<InventarioReportTablesProps> = ({
  subTab,
  products,
  kardex,
}) => {
  if (subTab === 'valorizado') {
    return (
      <table className="pk-table">
        <thead>
          <tr>
            <th>SKU</th>
            <th>Producto / Categoría</th>
            <th>Bodega</th>
            <th>Stock / Mín.</th>
            <th>Costo Unit.</th>
            <th>Precio Venta</th>
            <th>Valorizado Costo</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const low = p.stock <= p.minStock;
            return (
              <tr key={p.id}>
                <td style={{ fontWeight: 800 }}>{p.code}</td>
                <td>
                  <div style={{ fontWeight: 700 }}>{p.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{p.category}</div>
                </td>
                <td>{p.warehouseName || 'Principal'}</td>
                <td style={{ fontWeight: 700 }}>
                  {p.stock}{' '}
                  <span style={{ color: 'var(--pk-muted)', fontWeight: 400 }}>/ {p.minStock}</span>
                </td>
                <td>{formatCop(p.costPrice)}</td>
                <td>{formatCop(p.salePrice)}</td>
                <td style={{ fontWeight: 800 }}>{formatCop(p.costPrice * p.stock)}</td>
                <td>
                  <span className={`pk-badge ${low ? 'pk-badge-rose' : 'pk-badge-emerald'}`}>
                    {low ? 'Reponer' : 'Óptimo'}
                  </span>
                </td>
              </tr>
            );
          })}
          {products.length === 0 && (
            <tr>
              <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                No se encontraron referencias para el filtro actual.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    );
  }

  return (
    <table className="pk-table">
      <thead>
        <tr>
          <th>Fecha</th>
          <th>Tipo Movimiento</th>
          <th>Producto</th>
          <th>Bodega</th>
          <th>Cant.</th>
          <th>Saldo Final</th>
          <th>Referencia</th>
        </tr>
      </thead>
      <tbody>
        {kardex.map((k) => (
          <tr key={k.id}>
            <td>{formatDateTimeLabel(k.date)}</td>
            <td>
              <span className="pk-badge pk-badge-blue">{k.type}</span>
            </td>
            <td>
              <strong>{k.productCode}</strong> · {k.productName}
            </td>
            <td>{k.warehouseName || 'Principal'}</td>
            <td style={{ fontWeight: 700 }}>{k.qty}</td>
            <td>{k.balanceAfter}</td>
            <td>{k.reference || '—'}</td>
          </tr>
        ))}
        {kardex.length === 0 && (
          <tr>
            <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
              No hay movimientos de Kardex en el periodo consultado.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
};
