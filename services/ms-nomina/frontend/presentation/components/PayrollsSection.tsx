import React from 'react';
import {
  PkPrintButton,
  PkProcessNodes,
  PkProgressBar,
  PkTicketCard,
  formatCop,
} from '@platform/ui-sdk';
import type { NominaDisplayMode, PayrollSettlement } from '../../domain/models';
import { buildPayslipPayload, computeNetRatio } from '../../domain/rules';

export interface PayrollsSectionProps {
  readonly displayMode: NominaDisplayMode;
  readonly totalPayrollsCount: number;
  readonly filteredPayrolls: readonly PayrollSettlement[];
}

export const PayrollsSection: React.FC<PayrollsSectionProps> = ({
  displayMode,
  totalPayrollsCount,
  filteredPayrolls,
}) => {
  if (displayMode === 'board') {
    if (filteredPayrolls.length === 0) {
      return (
        <div className="pk-card">
          <div className="pk-card-body" style={{ textAlign: 'center', padding: 40, color: 'var(--pk-muted)' }}>
            {totalPayrollsCount === 0
              ? 'Aún no se han emitido colillas salariales. Haz clic en "+ Liquidar Nómina" para abrir el estudio.'
              : 'No se encontraron desprendibles con el filtro aplicado.'}
          </div>
        </div>
      );
    }

    return (
      <div className="pk-cards-showcase">
        {filteredPayrolls.map((pay) => {
          const netRatio = computeNetRatio(pay);
          return (
            <PkTicketCard
              key={pay.id}
              code={`#${pay.code}`}
              timeAgo={pay.createdAt}
              channelBadge={{ label: pay.period, tone: 'blue' }}
              title={pay.employeeName}
              subtitle={`${pay.employeePosition}`}
              metaLine={`🪪 ${pay.employeeCode} · CC ${pay.employeeDoc}`}
              items={[
                { name: 'Salario Básico Periodo', amount: formatCop(pay.baseSalary) },
                { name: 'Auxilios / Extras / Bonos', amount: `+${formatCop(pay.bonuses)}` },
                { name: 'Salud (4%) + Pensión (4%)', amount: `-${formatCop(pay.deductions)}` },
              ]}
              extraBody={
                <PkProgressBar
                  label="Proporción Neta Dispersada"
                  valueLabel={`${netRatio.toFixed(1)}%`}
                  pct={netRatio}
                  tone="emerald"
                />
              }
              totalLabel="NETO A PAGAR"
              totalValue={formatCop(pay.netPay)}
              paymentLabel="Dispersión Bancaria Directa"
              processNodes={[
                { step: 1, label: '1. Novedades', status: 'done' },
                { step: 2, label: '2. Liquidada', status: 'done' },
                { step: 3, label: '3. Dispersada', status: 'done' },
              ]}
              statusPill={{ label: 'Colilla Emitida y Dispersada', tone: 'emerald' }}
              secondaryActions={
                <PkPrintButton
                  label="🖨️ Imprimir Colilla Oficial"
                  payload={buildPayslipPayload(pay)}
                  variant="primary"
                />
              }
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">
          📋 Historial de Liquidaciones y Desprendibles ({filteredPayrolls.length})
        </div>
      </div>
      <div className="pk-card-body">
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Colilla</th>
                <th>Fecha</th>
                <th>Colaborador</th>
                <th>Periodo</th>
                <th className="pk-num">Salario Base</th>
                <th className="pk-num">Bonificaciones</th>
                <th className="pk-num">Deducciones</th>
                <th className="pk-num">Neto Pagado</th>
                <th>Flujo</th>
                <th>Desprendible</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayrolls.length === 0 ? (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                    Sin colillas registradas para el filtro actual.
                  </td>
                </tr>
              ) : (
                filteredPayrolls.map((pay) => (
                  <tr key={pay.id}>
                    <td>
                      <span className="pk-badge pk-badge-blue">{pay.code}</span>
                    </td>
                    <td>{pay.createdAt}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{pay.employeeName}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                        {pay.employeeCode} · CC {pay.employeeDoc} — {pay.employeePosition}
                      </div>
                    </td>
                    <td>{pay.period}</td>
                    <td className="pk-num">{formatCop(pay.baseSalary)}</td>
                    <td className="pk-num" style={{ color: 'var(--pk-emerald)', fontWeight: 700 }}>
                      +{formatCop(pay.bonuses)}
                    </td>
                    <td className="pk-num" style={{ color: 'var(--pk-rose)', fontWeight: 700 }}>
                      -{formatCop(pay.deductions)}
                    </td>
                    <td className="pk-num" style={{ fontWeight: 800, color: '#0f172a' }}>
                      {formatCop(pay.netPay)}
                    </td>
                    <td>
                      <PkProcessNodes
                        compact
                        steps={[
                          { step: 1, label: 'Novedades', status: 'done' },
                          { step: 2, label: 'Liquidada', status: 'done' },
                          { step: 3, label: 'Dispersada', status: 'done' },
                        ]}
                      />
                    </td>
                    <td>
                      <PkPrintButton label="🖨️ Colilla" payload={buildPayslipPayload(pay)} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
