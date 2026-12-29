import React from 'react';
import { PkKpiRow, formatCop } from '@platform/ui-sdk';
import type {
  PucAccount,
  SaveWorkingPaperInput,
  UgppAuditResult,
} from '../../domain/models';

interface UgppResultCardProps {
  periodYm: string;
  ugppResult: UgppAuditResult;
  accounts: PucAccount[];
  busy: boolean;
  onPostSuggestedPayrollVoucher: (result: UgppAuditResult, accounts: PucAccount[]) => Promise<void>;
  onSaveWorkingPaper: (payload: SaveWorkingPaperInput) => Promise<void>;
}

export const UgppResultCard: React.FC<UgppResultCardProps> = ({
  periodYm,
  ugppResult,
  accounts,
  busy,
  onPostSuggestedPayrollVoucher,
  onSaveWorkingPaper,
}) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">
        📊 Dictamen UGPP Periodo {ugppResult.periodYm} — Excesos Tope 40%:{' '}
        {ugppResult.excessAlertsCount} colaborador(es)
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="pk-btn pk-btn-outline pk-btn-sm"
          disabled={busy}
          onClick={() =>
            void onSaveWorkingPaper({
              paperType: 'AUDITORIA_UGPP',
              title: `Auditoría Nómina UGPP Ley 1393 (${ugppResult.employeesCount} empleados)`,
              periodYm: ugppResult.periodYm || periodYm,
              thirdPartyNit: 'UGPP-NOMINA',
              summaryValue: ugppResult.totalAdjustedIbc,
              verdict:
                ugppResult.excessAlertsCount > 0
                  ? `${ugppResult.excessAlertsCount} EXCESO(S) SOBRE TOPE 40% (+${formatCop(ugppResult.totalExcessIbc)} IBC)`
                  : 'NÓMINA CONFORME AL TOPE 40% LEY 1393',
              payload: {
                totalSalarial: ugppResult.totalSalary,
                totalNoSalarial: ugppResult.totalNonSalary,
                excesoTope40: ugppResult.totalExcessIbc,
                ibcAjustadoTotal: ugppResult.totalAdjustedIbc,
                aportesEmpleadorEstimados: ugppResult.totalEmployerContrib,
              },
            })
          }
        >
          💾 Guardar Papel UGPP
        </button>
        <button
          type="button"
          className="pk-btn pk-btn-primary pk-btn-sm"
          disabled={busy || ugppResult.suggestedVoucher.length === 0}
          onClick={() => void onPostSuggestedPayrollVoucher(ugppResult, accounts)}
        >
          📘 Causar Nómina Auditada en PUC
        </button>
      </div>
    </div>
    <div className="pk-card-body pk-stack">
      <PkKpiRow
        items={[
          { label: 'Total Devengado Salarial', value: formatCop(ugppResult.totalSalary), color: '#0f172a' },
          {
            label: 'Exceso > 40% Sumado al IBC',
            value: formatCop(ugppResult.totalExcessIbc),
            color: ugppResult.totalExcessIbc > 0 ? 'var(--pk-rose)' : 'var(--pk-emerald)',
          },
          { label: 'IBC Total Ajustado PILA', value: formatCop(ugppResult.totalAdjustedIbc), color: 'var(--pk-primary)' },
          { label: 'Aportes Empleador Estimados', value: formatCop(ugppResult.totalEmployerContrib), color: 'var(--pk-amber)' },
        ]}
      />
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Colaborador</th>
              <th className="pk-num">Salarial</th>
              <th className="pk-num">No Salarial (%)</th>
              <th className="pk-num">Tope 40%</th>
              <th className="pk-num">Exceso UGPP</th>
              <th className="pk-num">IBC Ajustado</th>
              <th className="pk-num">Valor Hora</th>
              <th className="pk-num">Aporte Empleador</th>
              <th>Dictamen</th>
            </tr>
          </thead>
          <tbody>
            {ugppResult.rows.map((r, idx) => (
              <tr key={`${r.docNumber}-${idx}`}>
                <td>
                  <div style={{ fontWeight: 700 }}>{r.employeeName}</div>
                  <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                    {r.docNumber} · {r.exoneratedArt114 ? 'Exonerado 114-1' : 'Pleno'}
                  </div>
                </td>
                <td className="pk-num">{formatCop(r.salaryTotal)}</td>
                <td className="pk-num">
                  {formatCop(r.nonSalaryPay)} ({r.nonSalaryPct}%)
                </td>
                <td className="pk-num">{formatCop(r.cap40Amount)}</td>
                <td
                  className="pk-num"
                  style={{
                    fontWeight: 800,
                    color: r.excessOver40 > 0 ? 'var(--pk-rose)' : 'var(--pk-emerald)',
                  }}
                >
                  {formatCop(r.excessOver40)}
                </td>
                <td className="pk-num" style={{ fontWeight: 700 }}>
                  {formatCop(r.adjustedIbc)}
                </td>
                <td className="pk-num">{formatCop(r.hourlyValueLaw2101)}</td>
                <td className="pk-num">{formatCop(r.employerContribEst)}</td>
                <td>
                  <span
                    className={`pk-badge ${r.excessOver40 > 0 ? 'pk-badge-amber' : 'pk-badge-emerald'}`}
                  >
                    {r.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
