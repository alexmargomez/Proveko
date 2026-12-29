import React from 'react';
import { PkConfirmModal } from '@platform/ui-sdk';
import type { ClientesActions } from '../../application/actions';
import { ContractStudioDialog } from '../components/ContractStudioDialog';
import { CustomerStudioDialog } from '../components/CustomerStudioDialog';
import { QuickContractModal } from '../components/QuickContractModal';
import { QuickTariffModal } from '../components/QuickTariffModal';
import { RegisterAbonoModal } from '../components/RegisterAbonoModal';
import { useClientesController } from '../hooks/useClientesController';
import { ContractsTariffsPage } from './ContractsTariffsPage';
import { CustomersDirectoryPage } from './CustomersDirectoryPage';
import { ReceivablesPage } from './ReceivablesPage';

export interface ClientesWorkspaceProps {
  readonly actions: ClientesActions;
}

export const ClientesWorkspace: React.FC<ClientesWorkspaceProps> = ({ actions }) => {
  const ctrl = useClientesController(actions);

  return (
    <div className="pk-stack">
      {ctrl.effectiveModule === 'directorio_clientes' && (
        <CustomersDirectoryPage
          customers={ctrl.data.customers}
          summary={ctrl.summary}
          busy={ctrl.busy}
          canBill={ctrl.canBill}
          onOpenNewCustomer={() => ctrl.customerForm.setOpen(true)}
          onQuickDebtAction={ctrl.handleQuickDebtAction}
          onBillCustomer={ctrl.handleBillCustomer}
          onRequestDelete={ctrl.modals.setCustomerToDelete}
        />
      )}

      {ctrl.effectiveModule === 'cartera_cxc' && (
        <ReceivablesPage
          pendingInvoices={ctrl.data.pendingInvoices}
          summary={ctrl.summary}
          searchQuery={ctrl.receivableSearch}
          onSearchQueryChange={ctrl.setReceivableSearch}
          busy={ctrl.busy}
          onOpenAbono={ctrl.modals.openAbonoModal}
        />
      )}

      {ctrl.effectiveModule === 'contratos_convenios' && (
        <ContractsTariffsPage
          contracts={ctrl.data.contracts}
          tariffs={ctrl.data.tariffs}
          summary={ctrl.summary}
          onOpenStudio={ctrl.modals.openContractStudio}
        />
      )}

      <CustomerStudioDialog
        form={ctrl.customerForm}
        nextCustomerCode={ctrl.data.nextCustomerCode}
        tariffs={ctrl.data.tariffs}
        contracts={ctrl.data.contracts}
        canCreateContractOrTariff={ctrl.canCreateContractOrTariff}
        busy={ctrl.busy}
        onSubmit={(e) => void ctrl.handleCreateCustomer(e)}
        onOpenNewTariffModal={() => ctrl.modals.setShowTariffModal(true)}
        onOpenNewContractModal={() => ctrl.modals.setShowContractModal(true)}
      />

      <ContractStudioDialog
        modals={ctrl.modals}
        nextContractCode={ctrl.data.nextContractCode}
        nextTariffCode={ctrl.data.nextTariffCode}
        tariffs={ctrl.data.tariffs}
        busy={ctrl.busy}
        onSubmit={(e) => void ctrl.handleSubmitContractStudio(e)}
      />

      <QuickContractModal
        modals={ctrl.modals}
        nextContractCode={ctrl.data.nextContractCode}
        tariffs={ctrl.data.tariffs}
        busy={ctrl.busy}
        onSubmit={(e) => void ctrl.handleCreateContractFromModal(e)}
      />

      <QuickTariffModal
        modals={ctrl.modals}
        nextTariffCode={ctrl.data.nextTariffCode}
        busy={ctrl.busy}
        onSubmit={(e) => void ctrl.handleCreateTariffFromModal(e)}
      />

      <RegisterAbonoModal
        modals={ctrl.modals}
        busy={ctrl.busy}
        onSubmit={(e) => void ctrl.handleSubmitAbono(e)}
      />

      <PkConfirmModal
        open={Boolean(ctrl.modals.customerToDelete)}
        title="Eliminar Cliente del Directorio"
        message={
          ctrl.modals.customerToDelete
            ? `¿Confirmas eliminar al tercero ${ctrl.modals.customerToDelete.name} (${ctrl.modals.customerToDelete.code})? Solo se permite eliminar clientes sin obligaciones activas en cartera.`
            : ''
        }
        confirmLabel="Eliminar Cliente"
        onConfirm={() => void ctrl.handleConfirmDeleteCustomer()}
        onCancel={() => ctrl.modals.setCustomerToDelete(null)}
        busy={ctrl.busy}
      />
    </div>
  );
};
