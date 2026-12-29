import React from 'react';
import { PkKpiRow, formatCop } from '@platform/ui-sdk';
import type { ComprasActions } from '../../application/actions';
import { OrderStudioDialog } from '../components/OrderStudioDialog';
import { OrdersSection } from '../components/OrdersSection';
import { SupplierDialogs } from '../components/SupplierDialogs';
import { SuppliersSection } from '../components/SuppliersSection';
import { useComprasController } from '../hooks/useComprasController';

export interface ComprasPageProps {
  readonly actions: ComprasActions;
}

export const ComprasPage: React.FC<ComprasPageProps> = ({ actions }) => {
  const ctrl = useComprasController(actions);
  const { data } = ctrl;

  return (
    <div className="pk-stack">
      <PkKpiRow
        items={[
          { label: 'Proveedores Homologados', value: String(data.suppliers.length), color: 'var(--pk-primary)' },
          { label: 'Órdenes Emitidas', value: String(data.orders.length), color: 'var(--pk-emerald)' },
          { label: 'Volumen Total Compras', value: formatCop(data.orderSummary.total), color: '#0f172a' },
          {
            label: 'Cuentas por Pagar CxP',
            value: formatCop(data.orderSummary.cxpTotal),
            color: data.orderSummary.cxpTotal > 0 ? 'var(--pk-amber)' : 'var(--pk-emerald)',
          },
        ]}
      />

      {ctrl.currentTab === 'ordenes_compra' && (
        <OrdersSection
          ordersCount={data.orders.length}
          filteredOrders={ctrl.filteredOrders}
          suppliers={data.suppliers}
          orderSummary={data.orderSummary}
          orderPill={ctrl.orderPill}
          onOrderPillChange={ctrl.setOrderPill}
          displayMode={ctrl.orderDisplayMode}
          onDisplayModeChange={ctrl.setOrderDisplayMode}
          search={ctrl.orderSearch}
          onSearchChange={ctrl.setOrderSearch}
          supplierFilter={ctrl.orderSupplierFilter}
          onSupplierFilterChange={ctrl.setOrderSupplierFilter}
          cajaEnabled={ctrl.cajaEnabled}
          onOpenOrderStudio={() => ctrl.setOrderStudioOpen(true)}
          onExportCsv={ctrl.handleExportOrdersCsv}
          onConciliateTreasury={ctrl.handleConciliateTreasury}
        />
      )}

      {ctrl.currentTab === 'directorio_proveedores' && (
        <SuppliersSection
          suppliers={data.suppliers}
          filteredSuppliers={ctrl.filteredSuppliers}
          ordersCount={data.orders.length}
          totalOrderVolume={data.orderSummary.total}
          supplierOrderStats={data.supplierOrderStats}
          supplierPill={ctrl.supplierPill}
          onSupplierPillChange={ctrl.setSupplierPill}
          displayMode={ctrl.supplierDisplayMode}
          onDisplayModeChange={ctrl.setSupplierDisplayMode}
          search={ctrl.supplierSearch}
          onSearchChange={ctrl.setSupplierSearch}
          canCreateOrders={ctrl.canCreateOrders}
          busy={ctrl.busy}
          onOpenSupplierStudio={() => ctrl.setSupplierStudioOpen(true)}
          onEmitOrderForSupplier={ctrl.openOrderStudioForSupplier}
          onRequestDeleteSupplier={ctrl.setDeleteTarget}
        />
      )}

      <OrderStudioDialog
        open={ctrl.orderStudioOpen}
        busy={ctrl.busy}
        nextOrderCode={data.nextOrderCode}
        orderStudioType={ctrl.orderStudioType}
        onOrderStudioTypeChange={ctrl.setOrderStudioType}
        previewTotalOrder={ctrl.previewTotalOrder}
        suppliers={data.suppliers}
        supplierId={ctrl.supplierId}
        onSupplierIdChange={ctrl.setSupplierId}
        canManageSuppliers={ctrl.canManageSuppliers}
        onOpenQuickSupplierModal={() => ctrl.setSupplierModalOpen(true)}
        invWarehouses={data.invWarehouses}
        warehouseId={ctrl.warehouseId}
        onWarehouseIdChange={ctrl.setWarehouseId}
        manualWarehouseName={ctrl.manualWarehouseName}
        onManualWarehouseNameChange={ctrl.setManualWarehouseName}
        creditTerm={ctrl.creditTerm}
        onCreditTermChange={ctrl.setCreditTerm}
        costCenterNote={ctrl.costCenterNote}
        onCostCenterNoteChange={ctrl.setCostCenterNote}
        useCatalogMode={ctrl.useCatalogMode}
        invProducts={data.invProducts}
        productId={ctrl.productId}
        onProductChange={ctrl.handleProductChange}
        manualProductCode={ctrl.manualProductCode}
        onManualProductCodeChange={ctrl.setManualProductCode}
        manualProductName={ctrl.manualProductName}
        onManualProductNameChange={ctrl.setManualProductName}
        qty={ctrl.qty}
        onQtyChange={ctrl.setQty}
        unitCost={ctrl.unitCost}
        onUnitCostChange={ctrl.setUnitCost}
        onClose={() => ctrl.setOrderStudioOpen(false)}
        onSubmit={ctrl.handleCreateOrder}
      />

      <SupplierDialogs
        busy={ctrl.busy}
        nextSupplierCode={data.nextSupplierCode}
        studioOpen={ctrl.supplierStudioOpen}
        onCloseStudio={() => ctrl.setSupplierStudioOpen(false)}
        studioType={ctrl.supplierStudioType}
        onStudioTypeChange={ctrl.setSupplierStudioType}
        quickModalOpen={ctrl.supplierModalOpen}
        onCloseQuickModal={() => ctrl.setSupplierModalOpen(false)}
        nit={ctrl.supNit}
        onNitChange={ctrl.setSupNit}
        name={ctrl.supName}
        onNameChange={ctrl.setSupName}
        city={ctrl.supCity}
        onCityChange={ctrl.setSupCity}
        phone={ctrl.supPhone}
        onPhoneChange={ctrl.setSupPhone}
        email={ctrl.supEmail}
        onEmailChange={ctrl.setSupEmail}
        onSubmitSupplier={ctrl.submitNewSupplier}
        deleteTarget={ctrl.deleteTarget}
        onConfirmDelete={ctrl.handleConfirmDeleteSupplier}
        onCancelDelete={() => ctrl.setDeleteTarget(null)}
      />
    </div>
  );
};
