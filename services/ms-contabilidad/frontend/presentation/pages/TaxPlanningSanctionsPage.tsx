import React, { useState } from 'react';
import { PkLiveHeader, formatCop } from '@platform/ui-sdk';
import type {
  FinancialStatementsSummary,
  RstSimulationInput,
  RstSimulationResult,
  SanctionCalcInput,
  SanctionCalcResult,
  SaveWorkingPaperInput,
  WorkingPaper,
} from '../../domain/models';
import { RstSimulatorTab } from '../components/RstSimulatorTab';
import { SanctionCalculatorTab } from '../components/SanctionCalculatorTab';
import { WorkingPapersTab } from '../components/WorkingPapersTab';

export interface TaxPlanningSanctionsPageProps {
  defaultUvt: number;
  financialSummary: FinancialStatementsSummary;
  workingPapers: WorkingPaper[];
  busy: boolean;
  onSimulateRst: (payload: RstSimulationInput) => Promise<RstSimulationResult>;
  onCalculateSanction: (payload: SanctionCalcInput) => Promise<SanctionCalcResult>;
  onSaveWorkingPaper: (payload: SaveWorkingPaperInput) => Promise<void>;
}

export const TaxPlanningSanctionsPage: React.FC<TaxPlanningSanctionsPageProps> = ({
  defaultUvt,
  financialSummary,
  workingPapers,
  busy,
  onSimulateRst,
  onCalculateSanction,
  onSaveWorkingPaper,
}) => {
  const todayYM = new Date().toISOString().slice(0, 7);
  const [subTab, setSubTab] = useState<'rst' | 'sanciones' | 'papeles'>('rst');
  const [uvtValue, setUvtValue] = useState(String(defaultUvt || 49799));

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Planeación Tributaria RST, Sanciones DIAN y Papeles de Trabajo"
        liveLabel={`UVT Base ${formatCop(Number(uvtValue || defaultUvt || 49799))}`}
        subtitle="Simulación comparativa Régimen Ordinario (35% + ICA) vs Régimen Simple (Ley 2277), liquidador sancionatorio Art. 640–644 E.T. y archivo auditable."
        pills={[
          { key: 'rst', label: '⚖️ Comparador Ordinario vs RST' },
          { key: 'sanciones', label: '🧮 Liquidador Sanciones DIAN (Form. 490)' },
          {
            key: 'papeles',
            label: '🗂️ Expediente Papeles de Trabajo',
            count: workingPapers.length,
          },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'rst' | 'sanciones' | 'papeles')}
      />

      {subTab === 'rst' && (
        <RstSimulatorTab
          todayYM={todayYM}
          uvtValue={uvtValue}
          defaultUvt={defaultUvt}
          financialSummary={financialSummary}
          busy={busy}
          onUvtValueChange={setUvtValue}
          onSimulateRst={onSimulateRst}
          onSaveWorkingPaper={onSaveWorkingPaper}
        />
      )}

      {subTab === 'sanciones' && (
        <SanctionCalculatorTab
          todayYM={todayYM}
          uvtValue={uvtValue}
          defaultUvt={defaultUvt}
          busy={busy}
          onUvtValueChange={setUvtValue}
          onCalculateSanction={onCalculateSanction}
          onSaveWorkingPaper={onSaveWorkingPaper}
        />
      )}

      {subTab === 'papeles' && <WorkingPapersTab workingPapers={workingPapers} />}
    </div>
  );
};
