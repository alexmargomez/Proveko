import React from 'react';
import { PkPrintButton, formatCop } from '@platform/ui-sdk';
import { buildOrderPrintPayload } from '../../domain/documents';
import type { PurchaseOrder } from '../../domain/models';

export interface OrderTableProps {
  readonly orders: readonly PurchaseOrder[];
}

export const OrderTable: React.FC<OrderTableProps> = ({ orders }) => (
  <div className="pk-card-body">
    <div className="pk-table-wrap">
      <table className="pk-table">
        <thead>
          <tr>
            <th>N° Orden</th>
            <th>Fecha</th>
            <th>Proveedor</th>
            <th>Producto / Descripción</th>
            <th>Bodega / Modalidad</th>
            <th className="num">Cant.</th>
            <th className="num">Costo Unit.</th>
            <th className="num">Total OC</th>
            <th>Kardex</th>
            <th>Imprimir</th>
          </tr>
        </thead>
        <tbody>
          {orders.length === 0 ? (
            <tr>
              <td colSpan={10} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                No se encontraron órdenes de compra para el criterio seleccionado.
              </td>
            </tr>
          ) : (
            orders.map((ord) => (
              <tr key={ord.id}>
                <td>
                  <span className="pk-badge pk-badge-emerald">{ord.code}</span>
                </td>
                <td>{ord.createdAt}</td>
                <td>
                  <div style={{ fontWeight: 700 }}>{ord.supplierName}</div>
                  <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>NIT {ord.supplierNit}</div>
                </td>
                <td>
                  {ord.productCode ? `${ord.productCode} — ` : ''}
                  {ord.productName}
                </td>
                <td>{ord.warehouseName}</td>
                <td className="num" style={{ fontWeight: 800 }}>
                  +{ord.qty}
                </td>
                <td className="num">{formatCop(ord.unitCost)}</td>
                <td className="num" style={{ fontWeight: 800, color: 'var(--pk-primary)' }}>
                  {formatCop(ord.totalCost)}
                </td>
                <td>
                  <span className={`pk-badge ${ord.inventorySynced ? 'pk-badge-blue' : 'pk-badge-slate'}`}>
                    {ord.inventorySynced ? 'Sincronizado' : 'Documental'}
                  </span>
                </td>
                <td>
                  <PkPrintButton label="🖨️ Orden" payload={buildOrderPrintPayload(ord)} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);
