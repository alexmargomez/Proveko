import React from 'react';
import { formatCop, ModuleGate, PkConfirmModal, PkKpiRow } from '@platform/ui-sdk';
import { InventarioRepository } from '../../domain/ports';
import {
  RestockModal,
  TransferModal,
  WarehouseModal,
} from '../components/InventoryActionModals';
import { KardexTab } from '../components/KardexTab';
import { ProductsStockTab } from '../components/ProductsStockTab';
import { ProductStudioDialog } from '../components/ProductStudioDialog';
import { RequestStudioDialog } from '../components/RequestStudioDialog';
import { SupplyRequestsTab } from '../components/SupplyRequestsTab';
import { WarehousesTab } from '../components/WarehousesTab';
import { useInventarioController } from '../hooks/useInventarioController';

interface InventarioWorkspaceProps {
  repository: InventarioRepository;
}

export const InventarioWorkspace: React.FC<InventarioWorkspaceProps> = ({ repository }) => {
  const ctrl = useInventarioController(repository);

  return (
    <div className="pk-stack">
      <PkKpiRow
        items={[
          { label: 'Referencias Activas', value: String(ctrl.state.products.length) },
          { label: 'Costo en Bodega', value: formatCop(ctrl.metrics.costVal) },
          {
            label: 'Potencial Comercial',
            value: formatCop(ctrl.metrics.saleVal),
            color: 'var(--pk-emerald)',
          },
          {
            label: 'Alertas Stock Mínimo',
            value: String(ctrl.metrics.lowCount),
            color: ctrl.metrics.lowCount > 0 ? '#b45309' : undefined,
          },
        ]}
      />

      {ctrl.currentTab === 'productos_stock' && (
        <ModuleGate module="productos_stock">
          <ProductsStockTab
            products={ctrl.state.products}
            warehouses={ctrl.state.warehouses}
            metrics={ctrl.metrics}
            valuationSegments={ctrl.valuationSegments}
            printPayload={ctrl.inventoryPrintPayload}
            busy={ctrl.busy}
            onOpenNewProduct={() => ctrl.setProductStudioOpen(true)}
            onExportCsv={ctrl.exportInventoryCsv}
            onDelta={ctrl.handleDelta}
            onRestock={ctrl.setRestockTarget}
            onTransfer={ctrl.setTransferTarget}
            onDelete={ctrl.setDeleteTarget}
          />
        </ModuleGate>
      )}

      {ctrl.currentTab === 'bodegas_traslados' && (
        <ModuleGate module="bodegas_traslados">
          <WarehousesTab
            warehouses={ctrl.state.warehouses}
            products={ctrl.state.products}
            totalCostVal={ctrl.metrics.costVal}
            onOpenNewWarehouse={() => ctrl.setWhModalOpen(true)}
          />
        </ModuleGate>
      )}

      {ctrl.currentTab === 'kardex_lotes' && (
        <ModuleGate module="kardex_lotes">
          <KardexTab kardex={ctrl.state.kardex} />
        </ModuleGate>
      )}

      {ctrl.currentTab === 'solicitudes_insumos' && (
        <ModuleGate module="solicitudes_insumos">
          <SupplyRequestsTab
            requests={ctrl.state.requests}
            onOpenNewRequest={() => ctrl.setRequestStudioOpen(true)}
          />
        </ModuleGate>
      )}

      <ProductStudioDialog
        open={ctrl.productStudioOpen}
        nextProductCode={ctrl.state.nextProductCode}
        warehouses={ctrl.state.warehouses}
        suppliers={ctrl.suppliers}
        warehouseId={ctrl.selectedWarehouseId}
        busy={ctrl.busy}
        onWarehouseChange={ctrl.setSelectedWarehouseId}
        onOpenNewWarehouse={() => ctrl.setWhModalOpen(true)}
        onClose={() => ctrl.setProductStudioOpen(false)}
        onSubmit={ctrl.handleCreateProduct}
      />

      <RequestStudioDialog
        open={ctrl.requestStudioOpen}
        nextRequestCode={ctrl.state.nextRequestCode}
        products={ctrl.state.products}
        defaultProductId={ctrl.defaultReqProductId}
        busy={ctrl.busy}
        onClose={() => ctrl.setRequestStudioOpen(false)}
        onSubmit={ctrl.handleCreateRequest}
      />

      <WarehouseModal
        open={ctrl.whModalOpen}
        nextWarehouseCode={ctrl.state.nextWarehouseCode}
        busy={ctrl.busy}
        onClose={() => ctrl.setWhModalOpen(false)}
        onSubmit={ctrl.handleCreateWarehouse}
      />

      <RestockModal
        target={ctrl.restockTarget}
        busy={ctrl.busy}
        onClose={() => ctrl.setRestockTarget(null)}
        onSubmit={ctrl.handleRestockSubmit}
      />

      <TransferModal
        target={ctrl.transferTarget}
        warehouses={ctrl.state.warehouses}
        busy={ctrl.busy}
        onClose={() => ctrl.setTransferTarget(null)}
        onSubmit={ctrl.handleTransferSubmit}
      />

      <PkConfirmModal
        open={Boolean(ctrl.deleteTarget)}
        title="Eliminar Referencia de Inventario"
        message={`¿Confirma la eliminación permanente del producto "${ctrl.deleteTarget?.name || ''}" (${ctrl.deleteTarget?.code || ''})?`}
        confirmLabel="Eliminar Producto"
        onConfirm={ctrl.handleConfirmDelete}
        onCancel={() => ctrl.setDeleteTarget(null)}
        busy={ctrl.busy}
      />
    </div>
  );
};
