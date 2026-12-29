import React from 'react';
import { PkConfirmModal, formatCop } from '@platform/ui-sdk';
import type { CajaRepository } from '../../domain/ports';
import { useCajaWorkspace } from '../hooks/useCajaWorkspace';
import { TreasuryStudioModal } from '../components/TreasuryStudioModal';
import { ArqueoGastosPage } from './ArqueoGastosPage';
import { BancosTesoreriaPage } from './BancosTesoreriaPage';

export interface CajaPageProps {
  readonly repository: CajaRepository;
}

export const CajaPage: React.FC<CajaPageProps> = ({ repository }) => {
  const ws = useCajaWorkspace(repository);

  return (
    <div className="pk-stack">
      {ws.currentTab === 'arqueo_gastos' && (
        <ArqueoGastosPage
          summary={ws.summary}
          posFeed={ws.posFeed}
          metrics={ws.metrics}
          allTurnIncomes={ws.allTurnIncomes}
          cajaPill={ws.cajaPill}
          onCajaPillChange={ws.setCajaPill}
          cajaDisplayMode={ws.cajaDisplayMode}
          onCajaDisplayModeChange={ws.setCajaDisplayMode}
          cajaSearch={ws.cajaSearch}
          onCajaSearchChange={ws.setCajaSearch}
          filteredIncomes={ws.filteredIncomes}
          filteredExpenses={ws.filteredExpenses}
          filteredCashDrawerIncomes={ws.filteredCashDrawerIncomes}
          filteredDigitalPosIncomes={ws.filteredDigitalPosIncomes}
          filteredVaultBankMovements={ws.filteredVaultBankMovements}
          hasBancosModule={ws.hasModule('bancos_tesoreria')}
          busy={ws.busy}
          onOpenStudio={ws.openTreasuryStudio}
          onExportCsv={ws.exportArqueoCsv}
          onRequestDeleteExpense={ws.setExpenseToDelete}
        />
      )}

      {ws.currentTab === 'bancos_tesoreria' && (
        <BancosTesoreriaPage
          summary={ws.summary}
          metrics={ws.metrics}
          allBankAndDigitalMovements={ws.allBankAndDigitalMovements}
          filteredBankMovements={ws.filteredBankMovements}
          bankPill={ws.bankPill}
          onBankPillChange={ws.setBankPill}
          bankDisplayMode={ws.bankDisplayMode}
          onBankDisplayModeChange={ws.setBankDisplayMode}
          bankSearch={ws.bankSearch}
          onBankSearchChange={ws.setBankSearch}
          bankTypeFilter={ws.bankTypeFilter}
          onBankTypeFilterChange={ws.setBankTypeFilter}
          onOpenStudio={ws.openTreasuryStudio}
          onExportCsv={ws.exportBancosCsv}
        />
      )}

      <TreasuryStudioModal
        open={ws.treasuryStudioOpen}
        busy={ws.busy}
        mode={ws.treasuryMode}
        onModeChange={ws.setTreasuryMode}
        onClose={() => ws.setTreasuryStudioOpen(false)}
        onSubmit={ws.submitTreasuryStudio}
        hasArqueoModule={ws.hasModule('arqueo_gastos')}
        hasBancosModule={ws.hasModule('bancos_tesoreria')}
        nextIncomeCode={ws.summary.nextIncomeCode}
        nextExpenseCode={ws.summary.nextExpenseCode}
        nextBankCode={ws.summary.nextBankCode}
        incomeDraft={ws.incomeDraft}
        onIncomeDraftChange={ws.setIncomeDraft}
        expenseDraft={ws.expenseDraft}
        onExpenseDraftChange={ws.setExpenseDraft}
        bankDraft={ws.bankDraft}
        onBankDraftChange={ws.setBankDraft}
      />

      <PkConfirmModal
        open={Boolean(ws.expenseToDelete)}
        title="Confirmar Anulación de Egreso"
        message={
          ws.expenseToDelete
            ? `¿Deseas anular definitivamente el comprobante de gasto ${ws.expenseToDelete.id} (${ws.expenseToDelete.description}) por valor de ${formatCop(ws.expenseToDelete.amount)}?`
            : ''
        }
        confirmLabel="Anular Egreso"
        onConfirm={ws.confirmDeleteExpense}
        onCancel={() => ws.setExpenseToDelete(null)}
        busy={ws.busy}
      />
    </div>
  );
};
