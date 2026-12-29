import React, { useState } from 'react';
import { PkKpiRow, PkPrintButton, PkSimpleSelect, formatCop } from '@platform/ui-sdk';
import type {
  FinancialStatementsSummary,
  RstSimulationInput,
  RstSimulationResult,
  SaveWorkingPaperInput,
} from '../../domain/models';
import { buildRstStudyPrintPayload } from '../utils/printPayloads';

interface RstSimulatorTabProps {
  todayYM: string;
  uvtValue: string;
  defaultUvt: number;
  financialSummary: FinancialStatementsSummary;
  busy: boolean;
  onUvtValueChange: (val: string) => void;
  onSimulateRst: (payload: RstSimulationInput) => Promise<RstSimulationResult>;
  onSaveWorkingPaper: (payload: SaveWorkingPaperInput) => Promise<void>;
}

export const RstSimulatorTab: React.FC<RstSimulatorTabProps> = ({
  todayYM,
  uvtValue,
  defaultUvt,
  financialSummary,
  busy,
  onUvtValueChange,
  onSimulateRst,
  onSaveWorkingPaper,
}) => {
  const [activityGroup, setActivityGroup] = useState('GRUPO_2');
  const [annualGrossIncome, setAnnualGrossIncome] = useState('420000000');
  const [annualCostsAndExpenses, setAnnualCostsAndExpenses] = useState('260000000');
  const [annualEmployerPension, setAnnualEmployerPension] = useState('8400000');
  const [icaRatePerMil, setIcaRatePerMil] = useState('9.66');
  const [rstResult, setRstResult] = useState<RstSimulationResult | null>(null);

  const handleLoadFromAccounting = () => {
    if (financialSummary.totalRevenue > 0) {
      setAnnualGrossIncome(String(Math.round(financialSummary.totalRevenue)));
      setAnnualCostsAndExpenses(
        String(Math.round(financialSummary.totalCosts + financialSummary.totalExpenses))
      );
    }
  };

  const handleRunRst = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onSimulateRst({
      activityGroup,
      annualGrossIncome: Number(annualGrossIncome || 0),
      annualCostsAndExpenses: Number(annualCostsAndExpenses || 0),
      annualEmployerPension: Number(annualEmployerPension || 0),
      icaRatePerMil: Number(icaRatePerMil || 9.66),
      uvtValue: Number(uvtValue || defaultUvt || 49799),
    });
    setRstResult(res);
  };

  return (
    <div className="pk-stack">
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">
            ⚖️ Planeación Anual: Régimen Ordinario de Renta (35% + ICA) vs Régimen Simple (RST)
          </div>
          {financialSummary.totalRevenue > 0 && (
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={handleLoadFromAccounting}
            >
              📘 Traer Ingresos y Costos del PUC
            </button>
          )}
        </div>
        <div className="pk-card-body">
          <form onSubmit={handleRunRst} className="pk-form-grid cols-3">
            <PkSimpleSelect
              label="Grupo de Actividad Económica RST (Ley 2277)"
              value={activityGroup}
              onChange={setActivityGroup}
              options={[
                { value: 'GRUPO_1', label: 'Grupo 1 — Tiendas pequeñas, minimercados y peluquería' },
                { value: 'GRUPO_2', label: 'Grupo 2 — Comercio mayor/menor, servicios técnicos e industria' },
                { value: 'GRUPO_3', label: 'Grupo 3 — Servicios profesionales y consultoría (Tope 12.000 UVT)' },
                { value: 'GRUPO_4', label: 'Grupo 4 — Expendio de comidas, bebidas y transporte' },
              ]}
            />
            <div className="pk-field">
              <label>Ingresos Brutos Anuales (COP) *</label>
              <input type="number" min="1" required value={annualGrossIncome} onChange={(e) => setAnnualGrossIncome(e.target.value)} />
            </div>
            <div className="pk-field">
              <label>Costos y Gastos Deducibles Anuales (COP)</label>
              <input type="number" min="0" value={annualCostsAndExpenses} onChange={(e) => setAnnualCostsAndExpenses(e.target.value)} />
            </div>
            <div className="pk-field">
              <label>Aportes Empleador a Pensión Anuales (Descuento RST)</label>
              <input type="number" min="0" value={annualEmployerPension} onChange={(e) => setAnnualEmployerPension(e.target.value)} />
            </div>
            <div className="pk-field">
              <label>Tarifa Municipal ICA (por mil ‰)</label>
              <input type="number" step="0.01" min="0.1" value={icaRatePerMil} onChange={(e) => setIcaRatePerMil(e.target.value)} />
            </div>
            <div className="pk-field">
              <label>Valor UVT Vigente (COP)</label>
              <input type="number" min="1" value={uvtValue} onChange={(e) => onUvtValueChange(e.target.value)} />
            </div>
            <div className="pk-form-actions pk-col-span-full">
              <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
                ⚖️ Simular Carga Tributaria Comparada
              </button>
            </div>
          </form>
        </div>
      </div>

      {rstResult && (
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">
              🏛️ Dictamen Recomendado: {rstResult.recommendedRegime} ({rstResult.grossIncomeUvt} UVT)
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                disabled={busy}
                onClick={() =>
                  void onSaveWorkingPaper({
                    paperType: 'PLANEACION_RST',
                    title: `Comparativo Ordinario vs RST (${rstResult.activityGroup})`,
                    periodYm: todayYM,
                    thirdPartyNit: 'PLANEACION',
                    summaryValue: Math.abs(rstResult.annualSavingsWithRst),
                    verdict: `${rstResult.recommendedRegime} · Diferencia anual ${formatCop(rstResult.annualSavingsWithRst)}`,
                    payload: { ...rstResult },
                  })
                }
              >
                💾 Guardar Papel RST
              </button>
              <PkPrintButton
                label="🖨️ Imprimir Estudio"
                variant="primary"
                hide80mm
                payload={buildRstStudyPrintPayload(rstResult, todayYM)}
              />
            </div>
          </div>
          <div className="pk-card-body pk-stack">
            <PkKpiRow
              items={[
                { label: 'Carga Total Régimen Ordinario', value: `${formatCop(rstResult.ordinaryTotalTax)} (${rstResult.ordinaryEffectivePct}%)`, color: '#0f172a' },
                { label: 'Carga Neta Régimen Simple (RST)', value: rstResult.eligibleForRst ? `${formatCop(rstResult.rstNetTax)} (${rstResult.rstEffectivePct}%)` : 'No Elegible', color: 'var(--pk-primary)' },
                { label: 'Descuento Pensión en RST', value: formatCop(rstResult.rstPensionDiscount), color: 'var(--pk-emerald)' },
                {
                  label: rstResult.annualSavingsWithRst >= 0 ? 'Ahorro Anual con RST' : 'Sobrecosto en RST',
                  value: formatCop(Math.abs(rstResult.annualSavingsWithRst)),
                  color: rstResult.annualSavingsWithRst > 0 ? 'var(--pk-emerald)' : 'var(--pk-amber)',
                },
              ]}
            />
            <div style={{ padding: 14, borderRadius: 12, border: '1px solid var(--pk-border)', background: 'rgba(2,132,199,0.06)', fontSize: 13.5 }}>
              <strong>Conclusión Técnica:</strong> {rstResult.recommendationExplanation}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
