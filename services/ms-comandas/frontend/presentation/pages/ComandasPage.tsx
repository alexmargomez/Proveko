import React, { useCallback, useMemo } from 'react';
import { ModuleGate } from '@platform/ui-sdk';
import type { DiningTable, WaiterRecord } from '../../domain/models';
import type { ComandasRepository } from '../../domain/ports';
import { buildWaiterSelectOptions } from '../../domain/selectors';
import { CatalogCrudModals } from '../components/CatalogCrudModals';
import { ComandasConfirmModals } from '../components/ComandasConfirmModals';
import { OrderStudioDialog } from '../components/OrderStudioDialog';
import { TableDetailModal } from '../components/TableDetailModal';
import { useCatalogModals } from '../hooks/useCatalogModals';
import { useComandasWorkspace } from '../hooks/useComandasWorkspace';
import { useOrderStudio } from '../hooks/useOrderStudio';
import { ComandasCatalogsPage, type CatalogModuleKey } from './ComandasCatalogsPage';
import { KitchenKdsPage } from './KitchenKdsPage';
import { SalonFloorPage } from './SalonFloorPage';

interface ComandasPageProps {
  repository: ComandasRepository;
}

const CATALOG_MODULES: readonly string[] = [
  'catalogo_mesas',
  'carta_servicios',
  'directorio_meseros',
  'historial_comandas',
];

export const ComandasPage: React.FC<ComandasPageProps> = ({ repository }) => {
  const ws = useComandasWorkspace(repository);
  const clearDetailModal = useCallback(() => ws.setDetailModalTableId(null), [ws]);

  const studio = useOrderStudio({
    repository,
    run: ws.run,
    reload: ws.reload,
    physicalTables: ws.physicalTables,
    menuItems: ws.menuItems,
    waiters: ws.waiters,
    channelFilter: ws.channelFilter,
    notesEnabled: ws.notesEnabled,
    onBeforeOpen: clearDetailModal,
  });

  const handleTableCreated = useCallback(
    (tbl: DiningTable) => {
      studio.patchDraft({
        tableId: tbl.id,
        ...(tbl.waiter ? { waiter: tbl.waiter } : {}),
      });
    },
    [studio]
  );

  const handleWaiterCreated = useCallback(
    (waiter: WaiterRecord) => {
      studio.patchDraft({ waiter: waiter.fullName });
    },
    [studio]
  );

  const modals = useCatalogModals({
    repository,
    run: ws.run,
    reload: ws.reload,
    waiters: ws.waiters,
    onTableCreated: handleTableCreated,
    onWaiterCreated: handleWaiterCreated,
  });

  const waiterSelectItems = useMemo(
    () => buildWaiterSelectOptions(ws.waiters, [studio.draft.waiter, modals.tableDraft.waiter]),
    [ws.waiters, studio.draft.waiter, modals.tableDraft.waiter]
  );

  const isCatalogModule = CATALOG_MODULES.includes(ws.currentModule);

  return (
    <ModuleGate module={ws.currentModule}>
      <div className="pk-stack">
        {ws.currentModule === 'monitor_cocina' ? (
          <KitchenKdsPage
            channelFilter={ws.channelFilter}
            onChannelFilterChange={ws.setChannelFilter}
            searchQuery={ws.searchQuery}
            onSearchChange={ws.setSearchQuery}
            busy={ws.busy}
            onRefresh={() => void ws.reload()}
            countsByChannel={ws.countsByChannel}
            filteredActiveOrders={ws.filteredActiveOrders}
            kanbanBuckets={ws.kanbanBuckets}
            onStageChange={ws.handleStageChange}
          />
        ) : isCatalogModule ? (
          <ComandasCatalogsPage
            moduleKey={ws.currentModule as CatalogModuleKey}
            physicalTables={ws.physicalTables}
            tables={ws.tables}
            menuItems={ws.menuItems}
            waiters={ws.waiters}
            orderHistory={ws.orderHistory}
            nextMenuCode={ws.nextMenuCode}
            nextWaiterCode={ws.nextWaiterCode}
            busy={ws.busy}
            onRefresh={() => void ws.reload()}
            onOpenNewTable={modals.openCreateTableModal}
            onEditTable={modals.openEditTableModal}
            onDeleteTable={ws.setTableToDelete}
            onOpenTableDetail={(tbl) => ws.setDetailModalTableId(tbl.id)}
            onOpenNewDish={modals.openCreateDishModal}
            onEditDish={modals.openEditDishModal}
            onDeleteDish={ws.setDishToDelete}
            onOpenNewWaiter={modals.openCreateWaiterModal}
            onEditWaiter={modals.openEditWaiterModal}
            onDeleteWaiter={ws.setWaiterToDelete}
            onOpenInvoiceModule={ws.openInvoiceInPos}
          />
        ) : (
          <SalonFloorPage
            salonView={ws.salonView}
            onSalonViewChange={ws.setSalonView}
            accountsSubTab={ws.accountsSubTab}
            onAccountsSubTabChange={ws.setAccountsSubTab}
            physicalTables={ws.physicalTables}
            filteredFloorTables={ws.filteredFloorTables}
            activeOrders={ws.activeOrders}
            nonTableOrders={ws.nonTableOrders}
            orderHistory={ws.orderHistory}
            totalLiveBilling={ws.totalLiveBilling}
            floorZoneList={ws.floorZoneList}
            floorZonePill={ws.floorZonePill}
            onFloorZonePillChange={ws.setFloorZonePill}
            channelFilter={ws.channelFilter}
            searchQuery={ws.searchQuery}
            onSearchChange={ws.setSearchQuery}
            busy={ws.busy}
            canManageOrders={ws.canManageOrders}
            onRefresh={() => void ws.reload()}
            onExportCsv={ws.handleExportLiveCsv}
            onSelectTable={ws.setDetailModalTableId}
            onStageChange={ws.handleStageChange}
            onOpenOrderStudio={studio.openOrderStudio}
            onPassToPos={ws.handlePassToPos}
            onOpenInvoiceModule={ws.openInvoiceInPos}
          />
        )}

        <TableDetailModal
          table={ws.detailModalTable}
          busy={ws.busy}
          canManageOrders={ws.canManageOrders}
          onClose={() => ws.setDetailModalTableId(null)}
          onStageChange={ws.handleStageChange}
          onOpenOrderStudio={studio.openOrderStudio}
          onRequestRemoveItem={ws.setItemToDelete}
          onPassToPos={ws.handlePassToPos}
        />

        <OrderStudioDialog
          open={studio.studioOpen}
          onClose={() => studio.setStudioOpen(false)}
          busy={ws.busy}
          notesEnabled={ws.notesEnabled}
          channel={studio.draft.channel}
          onChannelChange={studio.handleChannelChange}
          physicalTables={ws.physicalTables}
          waiterSelectItems={waiterSelectItems}
          tableId={studio.draft.tableId}
          onSelectTable={studio.handleSelectStudioTable}
          waiter={studio.draft.waiter}
          onWaiterChange={(waiter) => studio.patchDraft({ waiter })}
          guests={studio.draft.guests}
          onGuestsChange={(guests) => studio.patchDraft({ guests })}
          paymentMethod={studio.draft.paymentMethod}
          onPaymentMethodChange={(paymentMethod) => studio.patchDraft({ paymentMethod })}
          customerName={studio.draft.customerName}
          onCustomerNameChange={(customerName) => studio.patchDraft({ customerName })}
          customerPhone={studio.draft.customerPhone}
          onCustomerPhoneChange={(customerPhone) => studio.patchDraft({ customerPhone })}
          deliveryAddress={studio.draft.deliveryAddress}
          onDeliveryAddressChange={(deliveryAddress) => studio.patchDraft({ deliveryAddress })}
          cashChangeFor={studio.draft.cashChangeFor}
          onCashChangeForChange={(cashChangeFor) => studio.patchDraft({ cashChangeFor })}
          pickupWindow={studio.draft.pickupWindow}
          onPickupWindowChange={(pickupWindow) => studio.patchDraft({ pickupWindow })}
          menuCategories={studio.menuCategories}
          menuCategory={studio.menuCategory}
          onMenuCategoryChange={studio.setMenuCategory}
          menuSearch={studio.menuSearch}
          onMenuSearchChange={studio.setMenuSearch}
          quickNote={studio.quickNote}
          onQuickNoteChange={studio.setQuickNote}
          filteredStudioMenu={studio.filteredStudioMenu}
          selectedStudioTable={studio.selectedStudioTable}
          draftLines={studio.draft.draftLines}
          draftSubtotal={studio.draftSubtotal}
          existingTableTotal={studio.existingTableTotal}
          studioProjectedTotal={studio.studioProjectedTotal}
          onAddDish={studio.addDishToDraft}
          onUpdateQty={studio.updateDraftQty}
          onUpdateNote={studio.updateDraftNote}
          onRemoveLine={studio.removeDraftLine}
          onCreateTable={modals.openCreateTableModal}
          onCreateWaiter={modals.openCreateWaiterModal}
          onCreateDish={modals.openCreateDishModal}
          onSubmit={studio.handleSubmitStudioOrder}
        />

        <CatalogCrudModals
          busy={ws.busy}
          nextMenuCode={ws.nextMenuCode}
          nextWaiterCode={ws.nextWaiterCode}
          waiterSelectItems={waiterSelectItems}
          showTableModal={modals.showTableModal}
          editingTable={modals.editingTable}
          tableDraft={modals.tableDraft}
          onTableDraftChange={modals.setTableDraft}
          onCloseTableModal={modals.closeTableModal}
          onSaveTable={modals.handleSaveTable}
          onOpenCreateWaiter={modals.openCreateWaiterModal}
          showDishModal={modals.showDishModal}
          editingDish={modals.editingDish}
          dishDraft={modals.dishDraft}
          onDishDraftChange={modals.setDishDraft}
          onCloseDishModal={modals.closeDishModal}
          onSaveDish={modals.handleSaveMenuItem}
          showWaiterModal={modals.showWaiterModal}
          editingWaiter={modals.editingWaiter}
          waiterDraft={modals.waiterDraft}
          onWaiterDraftChange={modals.setWaiterDraft}
          onCloseWaiterModal={modals.closeWaiterModal}
          onSaveWaiter={modals.handleSaveWaiter}
        />

        <ComandasConfirmModals
          busy={ws.busy}
          itemToDelete={ws.itemToDelete}
          onConfirmRemoveItem={ws.confirmRemoveItem}
          onCancelRemoveItem={() => ws.setItemToDelete(null)}
          tableToDelete={ws.tableToDelete}
          onConfirmDeleteTable={ws.confirmDeleteTable}
          onCancelDeleteTable={() => ws.setTableToDelete(null)}
          dishToDelete={ws.dishToDelete}
          onConfirmDeleteDish={ws.confirmDeleteDish}
          onCancelDeleteDish={() => ws.setDishToDelete(null)}
          waiterToDelete={ws.waiterToDelete}
          onConfirmDeleteWaiter={ws.confirmDeleteWaiter}
          onCancelDeleteWaiter={() => ws.setWaiterToDelete(null)}
        />
      </div>
    </ModuleGate>
  );
};
