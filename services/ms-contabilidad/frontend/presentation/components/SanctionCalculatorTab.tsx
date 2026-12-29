import React, { useState } from 'react';
import { PkKpiRow, PkPrintButton, PkSimpleSelect, formatCop } from '@platform/ui-sdk';
import type {
  SanctionCalcInput,
  SanctionCalcResult,
  SaveWorkingPaperInput,
} from '../../domain/models';
import { buildSanctionPrintPayload } from '../utils/printPayloads';

interface SanctionCalculatorTabProps {
  todayYM: string;
  uvtValue: string;
  defaultUvt: number;
  busy: boolean;
  onUvtValueChange: (val: string) => void;
  onCalculateSanction: (payload: SanctionCalcInput) => Promise<SanctionCalcResult>;
  onSaveWorkingPaper: (payload: SaveWorkingPaperInput) => Promise<void>;
}

export const SanctionCalculatorTab: React.FC<SanctionCalculatorTabProps> = ({
  todayYM,
  uvtValue,
  defaultUvt,
  busy,
  onUvtValueChange,
  onCalculateSanction,
  onSaveWorkingPaper,
}) => {
  const [sanctionType, setSanctionType] = useState('EXTEMPORANEIDAD_VOLUNTARIA');
  const [taxAmountDue, setTaxAmountDue] = useState('18500000');
  const [grossIncomeFallback, setGrossIncomeFallback] = useState('0');
  const [monthsLate, setMonthsLate] = useState('3');
  const [art640Factor, setArt640Factor] = useState('0.5');
  const [sanctionResult, setSanctionResult] = useState<SanctionCalcResult | null>(null);

  const handleRunSanction = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onCalculateSanction({
      sanctionType,
      taxAmountDue: Number(taxAmountDue || 0),
      grossIncomeFallback: Number(grossIncomeFallback || 0),
      monthsLate: Number(monthsLate || 1),
      art640Factor: Number(art640Factor || 1),
      uvtValue: Number(uvtValue || defaultUvt || 49799),
    });
    setSanctionResult(res);
  };

  return (
    <div className="pk-stack">
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">
            🧮 Liquidador Forense de Sanciones DIAN (Art. 640, 641, 642 y 644 E.T. + Sanción Mínima 10 UVT)
          </div>
        </div>
        <div className="pk-card-body">
          <form onSubmit={handleRunSanction} className="pk-form-grid cols-3">
            <PkSimpleSelect
              label="Conducta Sancionable Estatuto Tributario"
              value={sanctionType}
              onChange={setSanctionType}
              options={[
                { value: 'EXTEMPORANEIDAD_VOLUNTARIA', label: 'Art. 641 — Extemporaneidad voluntaria (5% por mes o fracción)' },
                { value: 'EXTEMPORANEIDAD_EMPLAZAMIENTO', label: 'Art. 642 — Extemporaneidad tras emplazamiento (10% por mes)' },
                { value: 'CORRECCION_VOLUNTARIA', label: 'Art. 644 Num. 1 — Corrección voluntaria (10% mayor impuesto)' },
                { value: 'CORRECCION_EMPLAZAMIENTO', label: 'Art. 644 Num. 2 — Corrección tras emplazamiento (20%)' },
              ]}
            />
            <div className="pk-field">
              <label>Impuesto a Cargo o Mayor Valor Declarado (COP)</label>
              <input type="number" min="0" value={taxAmountDue} onChange={(e) => setTaxAmountDue(e.target.value)} />
            </div>
            <div className="pk-field">
              <label>Ingresos Brutos Periodo (si Impuesto a Cargo = $0)</label>
              <input type="number" min="0" value={grossIncomeFallback} onChange={(e) => setGrossIncomeFallback(e.target.value)} />
            </div>
            <div className="pk-field">
              <label>Meses o Fracción de Mes de Retraso</label>
              <input type="number" min="1" max="120" value={monthsLate} onChange={(e) => setMonthsLate(e.target.value)} />
            </div>
            <PkSimpleSelect
              label="Gradualidad y Favorabilidad Art. 640 E.T."
              value={art640Factor}
              onChange={setArt640Factor}
              options={[
                { value: '0.5', label: 'Reducción al 50% (Sin reincidencia en 2 años y voluntaria)' },
                { value: '0.75', label: 'Reducción al 75% (Sin reincidencia en 1 año o tras pliego)' },
                { value: '1', label: '100% Sin reducción Art. 640 E.T.' },
              ]}
            />
            <div className="pk-field">
              <label>Valor UVT Aplicable (COP)</label>
              <input type="number" min="1" value={uvtValue} onChange={(e) => onUvtValueChange(e.target.value)} />
            </div>
            <div className="pk-form-actions pk-col-span-full">
              <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
                🧮 Liquidar Sanción Oficial Form. 490
              </button>
            </div>
          </form>
        </div>
      </div>

      {sanctionResult && (
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">
              📑 Liquidación Sancionatoria — Pago Redondeado Form. 490:{' '}
              {formatCop(sanctionResult.finalPayable490)}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                disabled={busy}
                onClick={() =>
                  void onSaveWorkingPaper({
                    paperType: 'SANCION_DIAN',
                    title: `Liquidación Sanción ${sanctionResult.sanctionType}`,
                    periodYm: todayYM,
                    thirdPartyNit: 'DIAN-490',
                    summaryValue: sanctionResult.finalPayable490,
                    verdict: `${sanctionResult.normativeBasis} · Form. 490: ${formatCop(sanctionResult.finalPayable490)}`,
                    payload: { ...sanctionResult },
                  })
                }
              >
                💾 Guardar Papel Sanción
              </button>
              <PkPrintButton
                label="🖨️ Imprimir Liquidación"
                variant="primary"
                hide80mm
                payload={buildSanctionPrintPayload(sanctionResult, todayYM)}
              />
            </div>
          </div>
          <div className="pk-card-body">
            <PkKpiRow
              items={[
                { label: 'Sanción Base Preliminar', value: formatCop(sanctionResult.baseCalculated), color: '#0f172a' },
                { label: `Tras Gradualidad Art. 640 (${sanctionResult.art640FactorApplied * 100}%)`, value: formatCop(sanctionResult.afterArt640), color: 'var(--pk-primary)' },
                {
                  label: 'Piso Sanción Mínima (10 UVT)',
                  value: `${formatCop(sanctionResult.minimumSanction10Uvt)} ${sanctionResult.minimumFloorApplied ? '(Aplicado)' : ''}`,
                  color: sanctionResult.minimumFloorApplied ? 'var(--pk-amber)' : 'var(--pk-muted)',
                },
                { label: 'Total a Pagar Formulario 490', value: formatCop(sanctionResult.finalPayable490), color: 'var(--pk-rose)' },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
};
