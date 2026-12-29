import React from 'react';
import { PkPrintButton, formatCop } from '@platform/ui-sdk';
import type { Receivable } from '../../domain/models';
import { buildReceivablePrintPayload } from '../../domain/printPayloads';
import { computeReceivableProgress } from '../../domain/rules';

export interface ReceivablesTableViewProps {
  readonly receivables: readonly Receivable[];
  readonly busy: boolean;
  readonly onOpenAbono: (receivable: Receivable) => void;
}

export const ReceivablesTableView: React.FC<ReceivablesTableViewProps> = ({
  receivables,
  busy,
  onOpenAbono,
}) => (
  <div className="pk-card-body">
    <div className="pk-table-wrap">
      <table className="pk-table">
        <thead>
          <tr>
            <th>Factura</th>
            <th>Emisión</th>
            <th>Cliente / NIT</th>
            <th className="num">Total Factura</th>
            <th className="num">Abonado</th>
            <th className="num">Saldo Pendiente</th>
            <th>Abonos</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {receivables.map((inv) => {
            const { paid, abonosCount } = computeReceivableProgress(inv);
            return (
              <tr key={inv.invoiceId}>
                <td>
                  <strong>{inv.invoiceNumber}</strong>
                </td>
                <td>{inv.issueDate}</td>
                <td>
                  <strong>{inv.customerName}</strong>
                  <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>{inv.customerNit}</div>
                </td>
                <td className="num">{formatCop(inv.invoiceTotal)}</td>
                <td className="num" style={{ color: 'var(--pk-emerald)', fontWeight: 700 }}>
                  {formatCop(paid)}
                </td>
                <td className="num">
                  <span className="pk-badge pk-badge-amber">{formatCop(inv.pendingBalance)}</span>
                </td>
                <td>
                  <span className="pk-badge pk-badge-slate">{abonosCount} registro(s)</span>
                </td>
                <td>
                  <div className="pk-row-actions">
                    <button
                      type="button"
                      className="pk-btn pk-btn-emerald pk-btn-sm"
                      disabled={busy}
                      onClick={() => onOpenAbono(inv)}
                    >
                      💵 Registrar Abono
                    </button>
                    <PkPrintButton
                      label="🖨️ Estado de Cuenta"
                      payload={buildReceivablePrintPayload(inv, formatCop)}
                    />
                  </div>
                </td>
              </tr>
            );
          })}
          {receivables.length === 0 && (
            <tr>
              <td colSpan={8} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                No existen facturas con saldo pendiente de cobro en este momento.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);
