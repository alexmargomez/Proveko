import React from 'react';
import {
  ModuleGate,
  PkDistributionStrip,
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  formatCop,
} from '@platform/ui-sdk';
import type {
  BankMovement,
  CajaMetrics,
  CajaSummary,
  CashIncome,
  DisplayMode,
  Expense,
  PosFeedData,
  TreasuryStudioMode,
} from '../../domain/models';
import { buildArqueoPrintPayload } from '../../domain/documents';
import { ArqueoBoardView } from '../components/ArqueoBoardView';
import { ArqueoTableView } from '../components/ArqueoTableView';

export interface ArqueoGastosPageProps {
  readonly summary: CajaSummary;
  readonly posFeed: PosFeedData;
  readonly metrics: CajaMetrics;
  readonly allTurnIncomes: readonly CashIncome[];
  readonly cajaPill: string;
  readonly onCajaPillChange: (pill: string) => void;
  readonly cajaDisplayMode: DisplayMode;
  readonly onCajaDisplayModeChange: (mode: DisplayMode) => void;
  readonly cajaSearch: string;
  readonly onCajaSearchChange: (value: string) => void;
  readonly filteredIncomes: readonly CashIncome[];
  readonly filteredExpenses: readonly Expense[];
  readonly filteredCashDrawerIncomes: readonly CashIncome[];
  readonly filteredDigitalPosIncomes: readonly CashIncome[];
  readonly filteredVaultBankMovements: readonly BankMovement[];
  readonly hasBancosModule: boolean;
  readonly busy: boolean;
  readonly onOpenStudio: (preferred: TreasuryStudioMode) => void;
  readonly onExportCsv: () => void;
  readonly onRequestDeleteExpense: (expense: Expense) => void;
}

export const ArqueoGastosPage: React.FC<ArqueoGastosPageProps> = ({
  summary,
  posFeed,
  metrics,
  allTurnIncomes,
  cajaPill,
  onCajaPillChange,
  cajaDisplayMode,
  onCajaDisplayModeChange,
  cajaSearch,
  onCajaSearchChange,
  filteredIncomes,
  filteredExpenses,
  filteredCashDrawerIncomes,
  filteredDigitalPosIncomes,
  filteredVaultBankMovements,
  hasBancosModule,
  busy,
  onOpenStudio,
  onExportCsv,
  onRequestDeleteExpense,
}) => {
  const arqueoPayload = buildArqueoPrintPayload(summary, posFeed, metrics, formatCop);

  return (
    <ModuleGate module="arqueo_gastos">
      <div className="pk-stack">
        <PkLiveHeader
          title="Bóveda de Tesorería y Turno"
          liveLabel="Turno activo"
          subtitle="Monitoreo en vivo de efectivo en gaveta, aperturas de turno, medios digitales y comprobantes de egreso."
          pills={[
            { key: 'ALL', label: 'Todos', count: allTurnIncomes.length + summary.expenses.length },
            { key: 'INCOME', label: 'Ingresos', count: allTurnIncomes.length },
            { key: 'EXPENSE', label: 'Egresos / Gastos', count: summary.expenses.length },
          ]}
          activePill={cajaPill}
          onPillChange={onCajaPillChange}
          displayMode={cajaDisplayMode}
          onDisplayModeChange={onCajaDisplayModeChange}
          boardLabel="🎛️ Cabina en Vivo"
          tableLabel="📋 Libro de Caja"
          primaryActionLabel="+ Registrar Movimiento"
          onPrimaryAction={() => onOpenStudio(cajaPill === 'EXPENSE' ? 'EGRESO' : 'INGRESO')}
          extraActions={
            <>
              <button
                type="button"
                className="pk-btn pk-btn-outline"
                onClick={() => onOpenStudio('EGRESO')}
              >
                📤 + Gasto ({summary.nextExpenseCode})
              </button>
              <button type="button" className="pk-btn pk-btn-outline" onClick={onExportCsv}>
                📥 Exportar CSV
              </button>
              <PkPrintButton
                label="🖨️ Imprimir Arqueo de Caja"
                payload={arqueoPayload}
                variant="primary"
              />
            </>
          }
        />

        <PkKpiRow
          items={[
            {
              label: 'Efectivo Total (POS + Caja)',
              value: formatCop(metrics.combinedCashInflow),
              color: 'var(--pk-emerald)',
            },
            {
              label: 'Recaudo Digital Consolidado',
              value: formatCop(metrics.combinedDigitalInflow),
              color: 'var(--pk-primary)',
            },
            {
              label: 'Gastos Operativos',
              value: formatCop(summary.totalExpenses),
              color: 'var(--pk-rose)',
            },
            {
              label: 'Neto en Caja (Gaveta)',
              value: formatCop(metrics.netCashDrawer),
              color: '#0f172a',
            },
          ]}
        />

        <PkDistributionStrip
          title="Composición de Flujo del Turno: Efectivo en Gaveta vs Medios Digitales vs Egresos"
          segments={[
            {
              label: 'Efectivo Neto en Gaveta',
              value: Math.max(0, metrics.netCashDrawer),
              displayValue: formatCop(metrics.netCashDrawer),
              color: '#10b981',
            },
            {
              label: 'Medios Digitales y Bancos',
              value: Math.max(0, metrics.combinedDigitalInflow + summary.bankInTotal),
              displayValue: formatCop(metrics.combinedDigitalInflow + summary.bankInTotal),
              color: '#2563eb',
            },
            {
              label: 'Egresos Operativos',
              value: Math.max(0, summary.totalExpenses),
              displayValue: formatCop(summary.totalExpenses),
              color: '#ef4444',
            },
          ]}
        />

        <div className="pk-card" style={{ overflow: 'visible' }}>
          <div
            className="pk-datatable-toolbar"
            style={{ borderBottom: cajaDisplayMode === 'table' ? undefined : 'none' }}
          >
            <input
              type="search"
              className="pk-input pk-datatable-search"
              value={cajaSearch}
              onChange={(e) => onCajaSearchChange(e.target.value)}
              placeholder="🔎 Filtrar facturas POS, recibos de ingreso, egresos o bancos por código o concepto..."
            />
            <span className="pk-badge pk-badge-slate">
              {filteredIncomes.length + filteredExpenses.length} comprobantes en turno
            </span>
          </div>

          {cajaDisplayMode === 'table' && (
            <ArqueoTableView
              cajaPill={cajaPill}
              filteredIncomes={filteredIncomes}
              filteredExpenses={filteredExpenses}
              busy={busy}
              onRequestDeleteExpense={onRequestDeleteExpense}
            />
          )}
        </div>

        {cajaDisplayMode === 'board' && (
          <ArqueoBoardView
            filteredCashDrawerIncomes={filteredCashDrawerIncomes}
            filteredExpenses={filteredExpenses}
            filteredDigitalPosIncomes={filteredDigitalPosIncomes}
            filteredVaultBankMovements={filteredVaultBankMovements}
            hasBancosModule={hasBancosModule}
            busy={busy}
            onRequestDeleteExpense={onRequestDeleteExpense}
          />
        )}
      </div>
    </ModuleGate>
  );
};
