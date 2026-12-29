import React, { useMemo } from 'react';
import { useLicensing, useNavigation, useSession } from '@platform/ui-sdk';
import {
  VALID_FACTURACION_MODULES,
  type FacturacionModuleKey,
} from './domain/models';
import { createHttpFacturacionRepository } from './infrastructure/httpRepository';
import { useFacturacionWorkspace } from './presentation/hooks/useFacturacionWorkspace';
import { AdjustmentNoteStudioDialog } from './presentation/components/AdjustmentNoteStudioDialog';
import { InvoiceDetailModal } from './presentation/components/InvoiceDetailModal';
import { InvoiceFullscreenStudio } from './presentation/components/InvoiceFullscreenStudio';
import { QuickCustomerModal } from './presentation/components/QuickCustomerModal';
import { QuickVehicleModal } from './presentation/components/QuickVehicleModal';
import { AdjustmentNotesPage } from './presentation/pages/AdjustmentNotesPage';
import { CommercialInvoicesPage } from './presentation/pages/CommercialInvoicesPage';
import { ElectronicBillingDianPage } from './presentation/pages/ElectronicBillingDianPage';
import { QuotesPage } from './presentation/pages/QuotesPage';
import { WorkshopBillingPage } from './presentation/pages/WorkshopBillingPage';

export const FacturacionRootView: React.FC = () => {
  const session = useSession();
  const { hasService, hasModule } = useLicensing();
  const { navigateTo } = useNavigation();

  const repository = useMemo(
    () => createHttpFacturacionRepository(session),
    [session]
  );

  const ws = useFacturacionWorkspace(repository);

  const hasClientes = hasService('ms-clientes');
  const hasTaller = hasService('ms-taller');
  const hasTallerBilling = hasTaller && hasModule('facturas_taller');
  const hasDianModule = hasModule('facturacion_dian');
  const hasNotasModule = hasModule('notas_ajuste');

  const isTabAllowed = (modKey: string) =>
    modKey === 'facturas_taller' ? hasTallerBilling : hasModule(modKey);

  const currentTab: FacturacionModuleKey =
    VALID_FACTURACION_MODULES.includes(ws.activeModuleKey as FacturacionModuleKey) &&
    isTabAllowed(ws.activeModuleKey)
      ? (ws.activeModuleKey as FacturacionModuleKey)
      : VALID_FACTURACION_MODULES.find((m) => isTabAllowed(m)) || 'pos_mostrador';

  const sharedOverlays = (
    <>
      <InvoiceFullscreenStudio
        open={ws.invoiceStudioOpen}
        onClose={() => ws.setInvoiceStudioOpen(false)}
        busy={ws.busy}
        nextInvoiceNumber={ws.nextInvoiceNumber}
        initialState={ws.invoiceStudioDraft}
        customers={ws.customers}
        contracts={ws.contracts}
        tariffs={ws.tariffs}
        products={ws.products}
        vehicles={ws.vehicles}
        workers={ws.workers}
        comandaOrders={ws.comandaOrders}
        comandaMenu={ws.comandaMenu}
        onOpenNewCustomerModal={() => ws.setShowNewCustomerModal(true)}
        onOpenNewVehicleModal={() => ws.setShowNewVehicleModal(true)}
        onSubmit={ws.handleInvoiceStudioSubmit}
      />

      <AdjustmentNoteStudioDialog
        open={ws.noteStudioOpen}
        onClose={() => ws.setNoteStudioOpen(false)}
        busy={ws.busy}
        invoices={ws.invoices}
        nextCreditNoteNumber={ws.nextCreditNoteNumber}
        nextDebitNoteNumber={ws.nextDebitNoteNumber}
        preselectedInvoiceId={ws.noteStudioPreselectedInvId}
        editingNote={ws.editingNote}
        onSubmit={ws.handleNoteStudioSubmit}
      />

      <QuickCustomerModal
        open={ws.showNewCustomerModal}
        busy={ws.busy}
        onClose={() => ws.setShowNewCustomerModal(false)}
        onSubmit={ws.handleCreateQuickCustomer}
      />

      {hasTaller && (
        <QuickVehicleModal
          open={ws.showNewVehicleModal}
          busy={ws.busy}
          onClose={() => ws.setShowNewVehicleModal(false)}
          onSubmit={ws.handleCreateQuickVehicle}
        />
      )}

      <InvoiceDetailModal
        invoice={ws.selectedInvoice}
        customers={ws.customers}
        adjustmentNotes={ws.adjustmentNotes}
        onClose={() => ws.setSelectedInvoice(null)}
        onEditInvoice={ws.openEditInvoiceStudio}
      />
    </>
  );

  if (currentTab === 'facturacion_dian') {
    return (
      <>
        <ElectronicBillingDianPage
          invoices={ws.invoices}
          adjustmentNotes={ws.adjustmentNotes}
          customers={ws.customers}
          busy={ws.busy}
          onSendToDian={ws.handleSendToDian}
          onRespondDian={ws.handleRespondDian}
          onEditInvoice={ws.openEditInvoiceStudio}
          onEditNote={ws.openEditNoteStudio}
          onOpenNoteFromInvoice={(inv) => ws.openNoteStudioForInvoice(inv.id)}
        />
        {sharedOverlays}
      </>
    );
  }

  if (currentTab === 'notas_ajuste') {
    return (
      <>
        <AdjustmentNotesPage
          notes={ws.adjustmentNotes}
          busy={ws.busy}
          onOpenCreateNote={ws.openNoteStudioForInvoice}
          onEditNote={ws.openEditNoteStudio}
          onConfirmNote={ws.handleConfirmNote}
          onSendNoteToDian={(note) =>
            ws.handleSendToDian(
              note.noteKind === 'DEBIT' ? 'DEBIT_NOTE' : 'CREDIT_NOTE',
              note.id
            )
          }
        />
        {sharedOverlays}
      </>
    );
  }

  if (currentTab === 'cotizaciones') {
    return (
      <>
        <QuotesPage
          quotes={ws.quotes}
          nextQuoteNumber={ws.nextQuoteNumber}
          customers={ws.customers}
          products={ws.products}
          hasClientes={hasClientes}
          lastCreatedCustomerId={ws.lastCreatedCustomerId}
          busy={ws.busy}
          onOpenNewCustomerModal={() => ws.setShowNewCustomerModal(true)}
          onSaveQuote={ws.handleCreateQuote}
          onConvertQuoteToInvoice={ws.convertQuoteToInvoice}
        />
        {sharedOverlays}
      </>
    );
  }

  if (currentTab === 'facturas_taller' && hasTallerBilling) {
    return (
      <>
        <WorkshopBillingPage
          invoices={ws.invoices}
          customers={ws.customers}
          vehicles={ws.vehicles}
          onCreateWorkshopInvoice={() => ws.openCreateInvoiceStudio('TALLER')}
          onEditInvoice={ws.openEditInvoiceStudio}
        />
        {sharedOverlays}
      </>
    );
  }

  return (
    <>
      <CommercialInvoicesPage
        invoices={ws.invoices}
        customers={ws.customers}
        nextInvoiceNumber={ws.nextInvoiceNumber}
        busy={ws.busy}
        invoicePill={ws.invoicePill}
        onInvoicePillChange={ws.setInvoicePill}
        invoiceSearch={ws.invoiceSearch}
        onInvoiceSearchChange={ws.setInvoiceSearch}
        hasTallerBilling={hasTallerBilling}
        hasDianModule={hasDianModule}
        hasNotasModule={hasNotasModule}
        hasClientes={hasClientes}
        onCreateInvoice={() => ws.openCreateInvoiceStudio('MOSTRADOR')}
        onConfirmDraft={ws.handleConfirmDraftInvoice}
        onSendInvoiceToDian={(id) => ws.handleSendToDian('INVOICE', id)}
        onEditInvoice={ws.openEditInvoiceStudio}
        onOpenNoteForInvoice={ws.openNoteStudioForInvoice}
        onViewInvoice={ws.setSelectedInvoice}
        onNavigateToReceivables={() => navigateTo('ms-clientes', 'cartera_cxc')}
      />
      {sharedOverlays}
    </>
  );
};

export default FacturacionRootView;
