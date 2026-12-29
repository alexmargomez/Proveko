import React, { useMemo, useState } from 'react';
import {
  ModuleGate,
  PkDistributionStrip,
  PkKpiRow,
  PkLiveHeader,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import type { Contract, ContractStudioType, DisplayMode, Tariff } from '../../domain/models';
import {
  buildContractsCsvData,
  filterContracts,
  type ClientesPortfolioSummary,
} from '../../domain/rules';
import { ContractsBoardView } from '../components/ContractsBoardView';
import { ContractsTableView } from '../components/ContractsTableView';
import { TariffsSection } from '../components/TariffsSection';

export interface ContractsTariffsPageProps {
  readonly contracts: readonly Contract[];
  readonly tariffs: readonly Tariff[];
  readonly summary: ClientesPortfolioSummary;
  readonly onOpenStudio: (type: ContractStudioType) => void;
}

export const ContractsTariffsPage: React.FC<ContractsTariffsPageProps> = ({
  contracts,
  tariffs,
  summary,
  onOpenStudio,
}) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');
  const [activePill, setActivePill] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredContracts = useMemo(
    () => filterContracts(contracts, activePill, searchQuery),
    [contracts, activePill, searchQuery]
  );

  const exportCsv = () => {
    const csv = buildContractsCsvData(contracts);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  };

  return (
    <ModuleGate module="contratos_convenios">
      <div className="pk-stack">
        <PkLiveHeader
          title="Convenios Comerciales y Escalas Tarifarias"
          liveLabel="Ejecución activa"
          subtitle="Control presupuestal de acuerdos institucionales, saldos disponibles y listas de descuento."
          pills={[
            { key: 'ALL', label: 'Todos los Convenios', count: contracts.length },
            { key: 'AVAILABLE', label: 'Con Cupo Disponible', count: summary.contractsAvailableCount },
            { key: 'HIGH_EXEC', label: 'Ejecución ≥ 50%', count: summary.contractsHighExecCount },
          ]}
          activePill={activePill}
          onPillChange={setActivePill}
          displayMode={displayMode}
          onDisplayModeChange={setDisplayMode}
          boardLabel="🎛️ Tarjetas de Convenio"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Nuevo Convenio / Tarifa"
          onPrimaryAction={() => onOpenStudio('CORPORATIVO')}
          extraActions={
            <>
              <button
                type="button"
                className="pk-btn pk-btn-outline"
                onClick={() => onOpenStudio('TARIFARIO')}
              >
                🏷️ + Nueva Tarifa ({tariffs.length})
              </button>
              <button type="button" className="pk-btn pk-btn-outline" onClick={exportCsv}>
                📥 Exportar Convenios CSV
              </button>
            </>
          }
        />

        <PkKpiRow
          items={[
            { label: 'Convenios Registrados', value: String(contracts.length) },
            {
              label: 'Tarifarios Oficiales',
              value: String(tariffs.length),
              color: 'var(--pk-primary)',
            },
            {
              label: 'Presupuesto Total Contratado',
              value: formatCop(summary.totalBudgetCeiling),
            },
            {
              label: 'Saldo Convenios Disponible',
              value: formatCop(summary.totalAvailableContractBalance),
              color: 'var(--pk-emerald)',
            },
          ]}
        />

        <PkDistributionStrip
          title="Ejecución Consolidada de Bolsas Presupuestales Contratadas"
          segments={[
            {
              label: 'Saldo Presupuestal Disponible',
              value: summary.totalAvailableContractBalance,
              displayValue: formatCop(summary.totalAvailableContractBalance),
              color: '#10b981',
            },
            {
              label: 'Monto Consumido / Facturado',
              value: summary.totalConsumedContractBudget,
              displayValue: formatCop(summary.totalConsumedContractBudget),
              color: '#2563eb',
            },
          ]}
        />

        <div className="pk-card" style={{ overflow: 'visible' }}>
          <div
            className="pk-datatable-toolbar"
            style={{ borderBottom: displayMode === 'table' ? undefined : 'none' }}
          >
            <input
              type="search"
              className="pk-input pk-datatable-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="🔎 Filtrar convenios por código, entidad, NIT o tarifa..."
              aria-label="Filtrar convenios"
            />
            <span className="pk-badge pk-badge-slate">{filteredContracts.length} convenios</span>
          </div>

          {displayMode === 'table' && <ContractsTableView contracts={filteredContracts} />}
        </div>

        {displayMode === 'board' && <ContractsBoardView contracts={filteredContracts} />}

        <TariffsSection
          tariffs={tariffs}
          displayMode={displayMode}
          onCreateTariff={() => onOpenStudio('TARIFARIO')}
        />
      </div>
    </ModuleGate>
  );
};
