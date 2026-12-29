import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  downloadCsvUtf8,
  useAsyncAction,
  useLicensing,
  useNavigation,
  useToast,
} from '@platform/ui-sdk';
import type { ComprasActions } from '../../application/actions';
import { buildOrdersCsvData } from '../../domain/documents';
import type { DisplayMode, PurchaseOrder } from '../../domain/models';
import { filterOrders, filterSuppliers, resolveActiveTab } from '../../domain/rules';
import { useComprasData } from './useComprasData';
import { useOrderForm } from './useOrderForm';
import { useSupplierForm } from './useSupplierForm';

export const useComprasController = (actions: ComprasActions) => {
  const { hasService, hasModule } = useLicensing();
  const { activeModuleKey, navigateTo, incomingPayload, clearIncomingPayload } = useNavigation();
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();

  const [orderDisplayMode, setOrderDisplayMode] = useState<DisplayMode>('board');
  const [orderPill, setOrderPill] = useState('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderSupplierFilter, setOrderSupplierFilter] = useState('');

  const [supplierDisplayMode, setSupplierDisplayMode] = useState<DisplayMode>('board');
  const [supplierPill, setSupplierPill] = useState('ALL');
  const [supplierSearch, setSupplierSearch] = useState('');

  const inventoryEnabled = hasService('ms-inventario');
  const cajaEnabled = hasService('ms-caja');
  const currentTab = resolveActiveTab(activeModuleKey, hasModule);

  const orderForm = useOrderForm({ actions, run, toast, inventoryEnabled });

  const data = useComprasData(actions, inventoryEnabled, {
    onSuppliersLoaded: orderForm.syncSuppliersSelection,
    onLookupsLoaded: orderForm.syncLookupsSelection,
  });

  const supplierForm = useSupplierForm({
    actions,
    run,
    toast,
    reload: data.reload,
    onSupplierCreated: orderForm.setSupplierId,
  });

  useEffect(() => {
    if (!incomingPayload) return;
    if (typeof incomingPayload.supplierId === 'string' && incomingPayload.supplierId) {
      orderForm.setSupplierId(incomingPayload.supplierId);
    }
    if (typeof incomingPayload.productId === 'string' && incomingPayload.productId) {
      orderForm.setProductId(incomingPayload.productId);
    }
    if (currentTab === 'directorio_proveedores') {
      supplierForm.setSupplierStudioOpen(true);
    } else {
      orderForm.setOrderStudioOpen(true);
    }
    clearIncomingPayload();
  }, [
    incomingPayload,
    currentTab,
    clearIncomingPayload,
    orderForm.setSupplierId,
    orderForm.setProductId,
    orderForm.setOrderStudioOpen,
    supplierForm.setSupplierStudioOpen,
  ]);

  const handleProductChange = useCallback(
    (newProdId: string) => orderForm.selectProduct(newProdId, data.invProducts, data.invWarehouses),
    [orderForm.selectProduct, data.invProducts, data.invWarehouses]
  );

  const handleCreateOrder = useCallback(
    (e: React.FormEvent) => orderForm.submitOrder(e, data.invProducts, data.invWarehouses, data.reload),
    [orderForm.submitOrder, data.invProducts, data.invWarehouses, data.reload]
  );

  const handleExportOrdersCsv = useCallback(() => {
    const csv = buildOrdersCsvData(data.orders);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
    toast('Reporte CSV de órdenes de compra descargado.');
  }, [data.orders, toast]);

  const handleConciliateTreasury = useCallback(
    (ord: PurchaseOrder) => {
      navigateTo('ms-caja', 'bancos_tesoreria', {
        concept: `Pago OC ${ord.code} — ${ord.supplierName}`,
        amount: ord.totalCost,
        reference: ord.code,
      });
    },
    [navigateTo]
  );

  const filteredSuppliers = useMemo(
    () => filterSuppliers(data.suppliers, data.supplierOrderStats, supplierPill, supplierSearch),
    [data.suppliers, data.supplierOrderStats, supplierPill, supplierSearch]
  );

  const filteredOrders = useMemo(
    () => filterOrders(data.orders, orderSupplierFilter, orderPill, orderSearch),
    [data.orders, orderSupplierFilter, orderPill, orderSearch]
  );

  return {
    busy,
    currentTab,
    cajaEnabled,
    canCreateOrders: hasModule('ordenes_compra'),
    canManageSuppliers: hasModule('directorio_proveedores'),
    useCatalogMode: inventoryEnabled && data.invProducts.length > 0,
    data,
    filteredOrders,
    filteredSuppliers,
    orderDisplayMode,
    setOrderDisplayMode,
    orderPill,
    setOrderPill,
    orderSearch,
    setOrderSearch,
    orderSupplierFilter,
    setOrderSupplierFilter,
    supplierDisplayMode,
    setSupplierDisplayMode,
    supplierPill,
    setSupplierPill,
    supplierSearch,
    setSupplierSearch,
    ...orderForm,
    ...supplierForm,
    handleProductChange,
    handleCreateOrder,
    handleExportOrdersCsv,
    handleConciliateTreasury,
  };
};
