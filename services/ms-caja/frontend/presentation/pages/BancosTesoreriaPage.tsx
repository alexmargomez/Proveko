import React from 'react';
import {
  ModuleGate,
  PkDistributionStrip,
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  PkSimpleSelect,
  formatCop,
} from '@platform/ui-sdk';
import {
  BANK_MOVEMENT_TYPE_OPTIONS,
  type BankMovement,
  type CajaMetrics,
  type CajaSummary,
  type DisplayMode,
  type TreasuryStudioMode,
} from '../../domain/models';
import { buildBankExtractPrintPayload } from '../../domain/documents';
import { BancosBoardView } from '../components/BancosBoardView';
import { BancosTableView } from '../components/BancosTableView';

export interface BancosTesoreriaPageProps {
  readonly summary: CajaSummary;
  readonly metrics: CajaMetrics;
  readonly allBankAndDigitalMovements: readonly BankMovement[];
  readonly filteredBankMovements: readonly BankMovement[];
  readonly bankPill: string;
  readonly onBankPillChange: (pill: string) => void;
  readonly bankDisplayMode: DisplayMode;
  readonly onBankDisplayModeChange: (mode: DisplayMode) => void;
  readonly bankSearch: string;
  readonly onBankSearchChange: (value: string) => void;
  readonly bankTypeFilter: string;
  readonly onBankTypeFilterChange: (value: string) => void;
  readonly onOpenStudio: (preferred: TreasuryStudioMode) => void;
  readonly onExportCsv: () => void;
}

export const BancosTesoreriaPage: React.FC<BancosTesoreriaPageProps> = ({
  summary,
  metrics,
  allBankAndDigitalMovements,
  filteredBankMovements,
  bankPill,
  onBankPillChange,
  bankDisplayMode,
  onBankDisplayModeChange,
  bankSearch,
  onBankSearchChange,
  bankTypeFilter,
  onBankTypeFilterChange,
  onOpenStudio,
  onExportCsv,
}) => {
  const bankExtractPrintPayload = buildBankExtractPrintPayload(
    summary.bankMovements,
    metrics,
    summary.bankInTotal,
    summary.bankOutTotal,
    formatCop
  );

  return (
    <ModuleGate module="bancos_tesoreria">
      <div className="pk-stack">
        <PkLiveHeader
          title="Bóveda de Tesorería y Conciliación Bancaria"
          liveLabel="Turno activo"
          subtitle="Control de cuentas empresariales, billeteras digitales, consignaciones y giros a terceros."
          pills={[
            { key: 'ALL', label: 'Todos', count: allBankAndDigitalMovements.length },
            {
              key: 'INCOME',
              label: 'Ingresos',
              count: allBankAndDigitalMovements.filter((m) => m.movementType === 'Ingreso').length,
            },
            {
              key: 'EXPENSE',
              label: 'Egresos / Gastos',
              count: allBankAndDigitalMovements.filter((m) => m.movementType === 'Egreso').length,
            },
          ]}
          activePill={bankPill}
          onPillChange={onBankPillChange}
          displayMode={bankDisplayMode}
          onDisplayModeChange={onBankDisplayModeChange}
          boardLabel="🎛️ Cabina en Vivo"
          tableLabel="📋 Libro de Caja"
          primaryActionLabel="+ Registrar Movimiento"
          onPrimaryAction={() => onOpenStudio('BANCO')}
          extraActions={
            <>
              <button type="button" className="pk-btn pk-btn-outline" onClick={onExportCsv}>
                📥 Exportar CSV
              </button>
              <PkPrintButton
                label="🖨️ Imprimir Extracto Conciliación"
                variant="primary"
                payload={bankExtractPrintPayload}
              />
            </>
          }
        />

        <PkKpiRow
          items={[
            {
              label: 'Recaudo Digital Operativo',
              value: formatCop(metrics.combinedDigitalInflow),
              color: 'var(--pk-primary)',
            },
            {
              label: 'Consignaciones / Entradas',
              value: formatCop(summary.bankInTotal),
              color: 'var(--pk-emerald)',
            },
            {
              label: 'Pagos / Salidas Bancos',
              value: formatCop(summary.bankOutTotal),
              color: 'var(--pk-rose)',
            },
            {
              label: 'Saldo Conciliado Digital',
              value: formatCop(metrics.reconciledDigitalBalance),
              color: '#0f172a',
            },
          ]}
        />

        <PkDistributionStrip
          title="Posición de Liquidez Digital y Bancaria"
          segments={[
            {
              label: 'Recaudo Digital Operativo',
              value: Math.max(0, metrics.combinedDigitalInflow),
              displayValue: formatCop(metrics.combinedDigitalInflow),
              color: '#2563eb',
            },
            {
              label: 'Entradas Conciliadas Bancos',
              value: Math.max(0, summary.bankInTotal),
              displayValue: formatCop(summary.bankInTotal),
              color: '#10b981',
            },
            {
              label: 'Salidas y Giros Bancarios',
              value: Math.max(0, summary.bankOutTotal),
              displayValue: formatCop(summary.bankOutTotal),
              color: '#ef4444',
            },
          ]}
        />

        <div className="pk-card" style={{ overflow: 'visible' }}>
          <div
            className="pk-datatable-toolbar"
            style={{ borderBottom: bankDisplayMode === 'table' ? undefined : 'none' }}
          >
            <input
              type="search"
              className="pk-input pk-datatable-search"
              value={bankSearch}
              onChange={(e) => onBankSearchChange(e.target.value)}
              placeholder="🔎 Buscar movimiento bancario por código, cuenta, referencia o concepto..."
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 'min(100%, 220px)' }}>
                <PkSimpleSelect
                  ariaLabel="Filtrar por tipo de movimiento"
                  value={bankTypeFilter}
                  onChange={onBankTypeFilterChange}
                  allowClear
                  searchable={false}
                  placeholder="Todos los tipos"
                  options={[
                    { value: '', label: 'Todos los tipos' },
                    ...BANK_MOVEMENT_TYPE_OPTIONS,
                  ]}
                />
              </div>
              <span className="pk-badge pk-badge-slate">
                {filteredBankMovements.length} movimientos
              </span>
            </div>
          </div>

          {bankDisplayMode === 'table' && <BancosTableView movements={filteredBankMovements} />}
        </div>

        {bankDisplayMode === 'board' && <BancosBoardView movements={filteredBankMovements} />}
      </div>
    </ModuleGate>
  );
};
