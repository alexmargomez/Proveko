import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { AccountBalance, FinancialStatementsSummary } from '../../domain/models';

interface TrialBalanceTabProps {
  balances: AccountBalance[];
  summary: FinancialStatementsSummary;
  search: string;
  onSearchChange: (val: string) => void;
}

export const TrialBalanceTab: React.FC<TrialBalanceTabProps> = ({
  balances,
  summary,
  search,
  onSearchChange,
}) => (
  <div className="pk-card">
    <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
      <div>
        <div className="pk-card-title">Balance de Prueba por Subcuenta PUC</div>
        <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
          Sumas Débitos: <strong>{formatCop(summary.totalDebits)}</strong> · Sumas Créditos:{' '}
          <strong>{formatCop(summary.totalCredits)}</strong> ·{' '}
          <span style={{ color: 'var(--pk-emerald)', fontWeight: 700 }}>
            {summary.trialBalanceSquared ? 'SUMAS IGUALES CUADRADAS' : 'DESCUADRE DETECTADO'}
          </span>
        </div>
      </div>
      <input
        className="pk-input"
        style={{ minWidth: 'min(100%, 230px)', minHeight: 36 }}
        placeholder="Filtrar cuenta PUC o clase..."
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
    </div>
    <div className="pk-card-body">
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Código PUC</th>
              <th>Subcuenta</th>
              <th>Clase / Naturaleza</th>
              <th>Movimiento Débito</th>
              <th>Movimiento Crédito</th>
              <th>Saldo Final</th>
            </tr>
          </thead>
          <tbody>
            {balances.map((b) => (
              <tr key={b.accountId}>
                <td style={{ fontWeight: 900, fontFamily: 'monospace' }}>{b.code}</td>
                <td style={{ fontWeight: 600 }}>{b.name}</td>
                <td>
                  <span className="pk-badge pk-badge-blue">
                    {b.category} ({b.nature || 'Contable'})
                  </span>
                </td>
                <td>{formatCop(b.totalDebits)}</td>
                <td>{formatCop(b.totalCredits)}</td>
                <td style={{ fontWeight: 800 }}>{formatCop(b.netBalance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
