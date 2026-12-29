import React from 'react';
import { FeatureGate, PkPrintButton, formatCop } from '@platform/ui-sdk';
import type { Customer } from '../../domain/models';
import { buildCustomerPrintPayload } from '../../domain/printPayloads';

export interface CustomersTableViewProps {
  readonly customers: readonly Customer[];
  readonly busy: boolean;
  readonly canBill: boolean;
  readonly onQuickDebtAction: (customer: Customer) => void;
  readonly onBillCustomer: (customer: Customer) => void;
  readonly onRequestDelete: (customer: Customer) => void;
}

export const CustomersTableView: React.FC<CustomersTableViewProps> = ({
  customers,
  busy,
  canBill,
  onQuickDebtAction,
  onBillCustomer,
  onRequestDelete,
}) => (
  <div className="pk-card-body">
    <div className="pk-table-wrap">
      <table className="pk-table">
        <thead>
          <tr>
            <th>Código</th>
            <th>Cliente / NIT</th>
            <th>Contacto</th>
            <th>Convenio / Tarifa</th>
            <FeatureGate module="cartera_cxc" feature="cupo_credito_control">
              <th className="num">Cupo Crédito</th>
            </FeatureGate>
            <th className="num">Saldo Cartera</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((c) => (
            <tr key={c.id}>
              <td>
                <strong>{c.code}</strong>
              </td>
              <td>
                <strong>{c.name}</strong>
                <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>NIT {c.nit}</div>
              </td>
              <td>
                <div>{c.phone || '—'}</div>
                <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>
                  {c.email || c.address || '—'}
                </div>
              </td>
              <td>
                {c.contractCode ? (
                  <span className="pk-badge pk-badge-blue">{c.contractCode}</span>
                ) : (
                  <span className="pk-badge pk-badge-slate">Particular</span>
                )}
                <div style={{ fontSize: 11, color: 'var(--pk-muted)', marginTop: 3 }}>
                  {c.tariffName || 'Tarifa estándar'}
                </div>
              </td>
              <FeatureGate module="cartera_cxc" feature="cupo_credito_control">
                <td className="num">{formatCop(c.creditLimit)}</td>
              </FeatureGate>
              <td className="num">
                <span className={`pk-badge ${c.currentDebt > 0 ? 'pk-badge-amber' : 'pk-badge-emerald'}`}>
                  {formatCop(c.currentDebt)}
                </span>
              </td>
              <td>
                <div className="pk-row-actions">
                  {c.currentDebt > 0 && (
                    <button
                      type="button"
                      className="pk-btn pk-btn-amber pk-btn-sm"
                      onClick={() => onQuickDebtAction(c)}
                    >
                      💳 Abono CxC
                    </button>
                  )}
                  {canBill && (
                    <button
                      type="button"
                      className="pk-btn pk-btn-primary pk-btn-sm"
                      onClick={() => onBillCustomer(c)}
                    >
                      🧾 Facturar
                    </button>
                  )}
                  <PkPrintButton label="🖨️ Ficha" payload={buildCustomerPrintPayload(c, formatCop)} />
                  <button
                    type="button"
                    className="pk-btn pk-btn-danger pk-btn-sm"
                    disabled={busy}
                    onClick={() => onRequestDelete(c)}
                  >
                    Eliminar
                  </button>
                </div>
              </td>
            </tr>
          ))}
          {customers.length === 0 && (
            <tr>
              <td colSpan={7} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                No se encontraron clientes para el criterio consultado.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);
