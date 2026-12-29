import React from 'react';
import { PkDistributionStrip, formatCop } from '@platform/ui-sdk';
import type { FinancialStatementsSummary } from '../../domain/models';

interface IncomeStatementTabProps {
  summary: FinancialStatementsSummary;
}

export const IncomeStatementTab: React.FC<IncomeStatementTabProps> = ({ summary }) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">Estado de Resultados Integral (Pérdidas y Ganancias — PyG)</div>
    </div>
    <div className="pk-card-body pk-stack">
      <PkDistributionStrip
        title="Estructura de Resultados: Ingresos vs Costos de Venta vs Gastos Operacionales"
        segments={[
          {
            label: 'Ingresos (Clase 4)',
            value: Math.max(0, summary.totalRevenue),
            displayValue: formatCop(summary.totalRevenue),
            color: '#10b981',
          },
          {
            label: 'Costos Venta (Clase 6)',
            value: Math.max(0, summary.totalCosts),
            displayValue: formatCop(summary.totalCosts),
            color: '#f59e0b',
          },
          {
            label: 'Gastos Operacionales (Clase 5)',
            value: Math.max(0, summary.totalExpenses),
            displayValue: formatCop(summary.totalExpenses),
            color: '#ef4444',
          },
        ]}
      />

      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Rubro Estado de Resultados</th>
              <th>Clase PUC</th>
              <th>Valor Acumulado COP</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ fontWeight: 700 }}>(+) Ingresos Operacionales Brutos</td>
              <td>Clase 4</td>
              <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                {formatCop(summary.totalRevenue)}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 700 }}>(-) Costo de Ventas y Prestación de Servicios</td>
              <td>Clase 6</td>
              <td style={{ color: 'var(--pk-rose)' }}>{formatCop(summary.totalCosts)}</td>
            </tr>
            <tr style={{ background: '#f8fafc' }}>
              <td style={{ fontWeight: 900 }}>(=) UTILIDAD BRUTA OPERACIONAL</td>
              <td>4 − 6</td>
              <td style={{ fontWeight: 900 }}>{formatCop(summary.grossProfit)}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 700 }}>(-) Gastos de Administración y Ventas</td>
              <td>Clase 5</td>
              <td style={{ color: 'var(--pk-rose)' }}>{formatCop(summary.totalExpenses)}</td>
            </tr>
            <tr style={{ background: '#eff6ff' }}>
              <td style={{ fontWeight: 900, color: 'var(--pk-navy)' }}>
                (=) UTILIDAD / EXCEDENTE OPERACIONAL ANTES DE IMPUESTOS
              </td>
              <td>Resultado</td>
              <td
                style={{
                  fontWeight: 900,
                  fontSize: 15,
                  color: summary.netIncome >= 0 ? 'var(--pk-emerald)' : 'var(--pk-rose)',
                }}
              >
                {formatCop(summary.netIncome)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
