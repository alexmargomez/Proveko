import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { AuxiliaryLedgerRow } from '../../domain/models';

interface AuxiliaryLedgerTabProps {
  rows: AuxiliaryLedgerRow[];
  search: string;
  onSearchChange: (val: string) => void;
}

export const AuxiliaryLedgerTab: React.FC<AuxiliaryLedgerTabProps> = ({
  rows,
  search,
  onSearchChange,
}) => (
  <div className="pk-card">
    <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
      <div className="pk-card-title">
        Libro Auxiliar Detallado por Cuenta y Tercero ({rows.length})
      </div>
      <input
        className="pk-input"
        style={{ minWidth: 'min(100%, 260px)', minHeight: 36 }}
        placeholder="Filtrar por código PUC, tercero o NIT..."
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
    </div>
    <div className="pk-card-body">
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Comprobante</th>
              <th>Cuenta PUC</th>
              <th>Tercero / NIT</th>
              <th>Glosa</th>
              <th>Débito</th>
              <th>Crédito</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>{r.date}</td>
                <td style={{ fontWeight: 800 }}>{r.voucherCode}</td>
                <td>
                  <strong>{r.accountCode}</strong> · {r.accountName}
                </td>
                <td>
                  <div>{r.thirdParty}</div>
                  <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>NIT {r.nit}</div>
                </td>
                <td>{r.description}</td>
                <td style={{ fontWeight: 700 }}>{r.debit > 0 ? formatCop(r.debit) : '—'}</td>
                <td style={{ fontWeight: 700, color: 'var(--pk-emerald)' }}>
                  {r.credit > 0 ? formatCop(r.credit) : '—'}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                  Sin movimientos auxiliares para el criterio consultado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
