import React, { useMemo } from 'react';
import { ModuleGate, useSession } from '@platform/ui-sdk';
import { createHttpContabilidadRepository } from './infrastructure/httpRepository';
import { useContabilidadWorkspace } from './presentation/hooks/useContabilidadWorkspace';
import { ExogenaUgppPage } from './presentation/pages/ExogenaUgppPage';
import { FinancialStatementsPage } from './presentation/pages/FinancialStatementsPage';
import { PucAccountsPage } from './presentation/pages/PucAccountsPage';
import { TaxPlanningSanctionsPage } from './presentation/pages/TaxPlanningSanctionsPage';
import { TaxRetentionsPage } from './presentation/pages/TaxRetentionsPage';

export const ContabilidadRootView: React.FC = () => {
  const session = useSession();
  const repository = useMemo(() => createHttpContabilidadRepository(session), [session]);
  const ws = useContabilidadWorkspace(repository);

  return (
    <ModuleGate module={ws.currentModule}>
      {ws.currentModule === 'comprobantes_puc' && (
        <PucAccountsPage
          nextVoucherCode={ws.snapshot.nextVoucherCode}
          accounts={ws.snapshot.pucAccounts}
          vouchers={ws.snapshot.vouchers}
          closedPeriods={ws.snapshot.closedPeriods}
          customers={ws.customers}
          busy={ws.busy}
          onRefresh={() => void ws.reload()}
          onCreateAccount={ws.handleCreateAccount}
          onCreateVoucher={ws.handleCreateVoucher}
          onClosePeriod={ws.handleClosePeriod}
          onReopenPeriod={ws.handleReopenPeriod}
        />
      )}

      {ws.currentModule === 'estados_financieros' && (
        <FinancialStatementsPage
          balances={ws.snapshot.balances}
          vouchers={ws.snapshot.vouchers}
          summary={ws.snapshot.financialStatements}
          onRefresh={() => void ws.reload()}
        />
      )}

      {ws.currentModule === 'impuestos_retenciones' && (
        <TaxRetentionsPage
          nextRetentionCode={ws.snapshot.nextRetentionCode}
          retentions={ws.snapshot.retentions}
          balances={ws.snapshot.balances}
          daneMunicipalities={ws.snapshot.daneMunicipalities}
          customers={ws.customers}
          busy={ws.busy}
          onRefresh={() => void ws.reload()}
          onCreateRetention={ws.handleCreateRetention}
          onValidateNitApi={ws.handleValidateNitApi}
        />
      )}

      {ws.currentModule === 'exogena_ugpp' && (
        <ExogenaUgppPage
          exogenaDraft={ws.snapshot.exogenaDraft}
          defaultSmmlv={ws.snapshot.defaultSmmlv}
          employees={ws.employees}
          accounts={ws.snapshot.pucAccounts}
          busy={ws.busy}
          onRefresh={() => void ws.reload()}
          onRunUgppAudit={ws.handleRunUgppAudit}
          onPostSuggestedPayrollVoucher={ws.handlePostSuggestedPayrollVoucher}
          onSaveWorkingPaper={ws.handleSaveWorkingPaper}
        />
      )}

      {ws.currentModule === 'planeacion_sanciones' && (
        <TaxPlanningSanctionsPage
          defaultUvt={ws.snapshot.defaultUvt}
          financialSummary={ws.snapshot.financialStatements}
          workingPapers={ws.snapshot.workingPapers}
          busy={ws.busy}
          onSimulateRst={ws.handleSimulateRst}
          onCalculateSanction={ws.handleCalculateSanction}
          onSaveWorkingPaper={ws.handleSaveWorkingPaper}
        />
      )}
    </ModuleGate>
  );
};

export default ContabilidadRootView;
