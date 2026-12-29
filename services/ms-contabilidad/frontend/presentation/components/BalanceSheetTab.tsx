import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { AccountBalance, FinancialStatementsSummary } from '../../domain/models';

interface BalanceSheetTabProps {
  balances: AccountBalance[];
  summary: FinancialStatementsSummary;
}

export const BalanceSheetTab: React.FC<BalanceSheetTabProps> = ({ balances, summary }) => (
  <div className="pk-grid-2">
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">Activos (Clase 1)</div>
        <span className="pk-badge pk-badge-blue">{formatCop(summary.totalAssets)}</span>
      </div>
      <div className="pk-card-body">
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>PUC</th>
                <th>Cuenta de Activo</th>
                <th>Saldo</th>
              </tr>
            </thead>
            <tbody>
              {balances
                .filter((b) => b.code.startsWith('1') && b.netBalance !== 0)
                .map((b) => (
                  <tr key={b.accountId}>
                    <td style={{ fontWeight: 800 }}>{b.code}</td>
                    <td>{b.name}</td>
                    <td style={{ fontWeight: 700 }}>{formatCop(b.netBalance)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">Pasivo + Patrimonio + Resultado (2 + 3)</div>
        <span
          className={`pk-badge ${
            summary.patrimonialEquationBalanced ? 'pk-badge-emerald' : 'pk-badge-amber'
          }`}
        >
          {formatCop(summary.equityPlusLiabilitiesAndNet)}
        </span>
      </div>
      <div className="pk-card-body">
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>PUC</th>
                <th>Cuenta Pasivo / Patrimonio</th>
                <th>Saldo</th>
              </tr>
            </thead>
            <tbody>
              {balances
                .filter(
                  (b) => (b.code.startsWith('2') || b.code.startsWith('3')) && b.netBalance !== 0
                )
                .map((b) => (
                  <tr key={b.accountId}>
                    <td style={{ fontWeight: 800 }}>{b.code}</td>
                    <td>{b.name}</td>
                    <td style={{ fontWeight: 700 }}>{formatCop(b.netBalance)}</td>
                  </tr>
                ))}
              <tr style={{ background: '#eff6ff' }}>
                <td style={{ fontWeight: 800 }}>3605</td>
                <td style={{ fontWeight: 700 }}>Resultado del Ejercicio Actual</td>
                <td style={{ fontWeight: 800 }}>{formatCop(summary.netIncome)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 12, fontSize: 12.5, fontWeight: 700 }}>
          Verificación Ecuación Patrimonial (Activo = Pasivo + Patrimonio + Resultado):{' '}
          <span
            style={{
              color: summary.patrimonialEquationBalanced ? 'var(--pk-emerald)' : 'var(--pk-rose)',
            }}
          >
            {summary.patrimonialEquationBalanced
              ? 'CUADRADA AL CENTAVO ($0 diferencia)'
              : `Diferencia: ${formatCop(summary.equationDifference)}`}
          </span>
        </div>
      </div>
    </div>
  </div>
);
