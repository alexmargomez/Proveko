import React from 'react';
import { PkPrintButton, formatCop } from '@platform/ui-sdk';
import type { BankMovement } from '../../domain/models';
import { buildBankReceiptPayload } from '../../domain/documents';

export interface BancosTableViewProps {
  readonly movements: readonly BankMovement[];
}

export const BancosTableView: React.FC<BancosTableViewProps> = ({ movements }) => (
  <div className="pk-card-body">
    <div className="pk-table-wrap">
      <table className="pk-table">
        <thead>
          <tr>
            <th>Código</th>
            <th>Fecha</th>
            <th>Cuenta / Billetera</th>
            <th>Tipo</th>
            <th>Referencia</th>
            <th>Concepto</th>
            <th className="num">Valor</th>
            <th>Comprobante</th>
          </tr>
        </thead>
        <tbody>
          {movements.length === 0 ? (
            <tr>
              <td colSpan={8} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                Aún no se han registrado movimientos de conciliación bancaria para el filtro seleccionado.
              </td>
            </tr>
          ) : (
            movements.map((m) => {
              const isIn = m.movementType === 'Ingreso';
              return (
                <tr key={m.id}>
                  <td>
                    <span className="pk-badge pk-badge-blue">{m.id}</span>
                  </td>
                  <td>{m.date}</td>
                  <td style={{ fontWeight: 700 }}>{m.accountName}</td>
                  <td>
                    <span className={`pk-badge ${isIn ? 'pk-badge-emerald' : 'pk-badge-amber'}`}>
                      {m.movementType}
                    </span>
                  </td>
                  <td>{m.reference || '—'}</td>
                  <td>{m.concept}</td>
                  <td
                    className="num"
                    style={{ fontWeight: 800, color: isIn ? 'var(--pk-emerald)' : 'var(--pk-rose)' }}
                  >
                    {isIn ? '+' : '-'}
                    {formatCop(m.amount)}
                  </td>
                  <td>
                    <PkPrintButton label="🖨️ Soporte" payload={buildBankReceiptPayload(m)} />
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </div>
);
