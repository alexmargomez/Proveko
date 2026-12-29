import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  downloadCsvUtf8,
  formatCop,
  useAsyncAction,
  useLicensing,
  useNavigation,
  useToast,
} from '@platform/ui-sdk';
import {
  adjustStockDeltaAction,
  createSupplyRequestAction,
  createWarehouseAction,
  deleteProductAction,
  loadInventorySnapshot,
  ProductDraftParams,
  registerProductAction,
  restockProductAction,
  transferProductAction,
} from '../../application/actions';
import {
  CreateWarehouseInput,
  EMPTY_INVENTORY_STATE,
  InventoryState,
  Product,
  RestockProductInput,
  SupplierRef,
  TransferProductInput,
} from '../../domain/models';
import { InventarioRepository } from '../../domain/ports';
import {
  buildInventoryCsvRows,
  buildInventoryPrintPayload,
  buildValuationSegments,
  computeInventoryMetrics,
  INVENTORY_CSV_HEADERS,
} from '../../domain/rules';

export function useInventarioController(repository: InventarioRepository) {
  const { activeModuleKey, incomingPayload, clearIncomingPayload } = useNavigation();
  const { hasService } = useLicensing();
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();

  const [state, setState] = useState<InventoryState>(EMPTY_INVENTORY_STATE);
  const [suppliers, setSuppliers] = useState<SupplierRef[]>([]);

  const [productStudioOpen, setProductStudioOpen] = useState(false);
  const [requestStudioOpen, setRequestStudioOpen] = useState(false);
  const [whModalOpen, setWhModalOpen] = useState(false);
  const [restockTarget, setRestockTarget] = useState<Product | null>(null);
  const [transferTarget, setTransferTarget] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const [selectedWarehouseId, setSelectedWarehouseId] = useState('');
  const [defaultReqProductId, setDefaultReqProductId] = useState('');

  const currentTab = activeModuleKey || 'productos_stock';
  const hasCompras = hasService('ms-compras');

  const reload = useCallback(async () => {
    try {
      const snapshot = await loadInventorySnapshot(repository, hasCompras);
      setState(snapshot.state);
      setSuppliers(snapshot.suppliers);
      if (snapshot.state.warehouses.length > 0) {
        const firstWhId = snapshot.state.warehouses[0].id;
        setSelectedWarehouseId((prev) => prev || firstWhId);
      }
      if (snapshot.state.products.length > 0) {
        const firstProdId = snapshot.state.products[0].id;
        setDefaultReqProductId((prev) => prev || firstProdId);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error cargando inventario');
    }
  }, [hasCompras, repository, toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!incomingPayload) return;
    if (currentTab === 'solicitudes_insumos') {
      setRequestStudioOpen(true);
    } else if (currentTab === 'productos_stock') {
      setProductStudioOpen(true);
    }
    clearIncomingPayload();
  }, [incomingPayload, currentTab, clearIncomingPayload]);

  const metrics = useMemo(() => computeInventoryMetrics(state.products), [state.products]);

  const valuationSegments = useMemo(
    () => buildValuationSegments(state.warehouses, state.products, metrics, formatCop),
    [state.warehouses, state.products, metrics]
  );

  const inventoryPrintPayload = useMemo(
    () => buildInventoryPrintPayload(state.nextProductCode, state.products, metrics.costVal),
    [state.nextProductCode, state.products, metrics.costVal]
  );

  const handleCreateProduct = useCallback(
    async (draft: Omit<ProductDraftParams, 'suppliers'>): Promise<boolean> => {
      const result = await run(async () => {
        await registerProductAction(repository, { ...draft, suppliers });
        setProductStudioOpen(false);
        toast('Producto registrado en el centro logístico');
        await reload();
        return true;
      });
      return Boolean(result);
    },
    [reload, repository, run, suppliers, toast]
  );

  const handleDelta = useCallback(
    (product: Product, delta: number) => {
      void run(async () => {
        await adjustStockDeltaAction(repository, product.id, delta);
        await reload();
      });
    },
    [reload, repository, run]
  );

  const handleCreateWarehouse = useCallback(
    async (input: CreateWarehouseInput): Promise<boolean> => {
      const result = await run(async () => {
        const created = await createWarehouseAction(repository, input);
        setWhModalOpen(false);
        if (created?.id) {
          setSelectedWarehouseId(created.id);
        }
        toast('Bodega creada correctamente');
        await reload();
        return true;
      });
      return Boolean(result);
    },
    [reload, repository, run, toast]
  );

  const handleRestockSubmit = useCallback(
    async (input: RestockProductInput): Promise<boolean> => {
      if (!restockTarget) return false;
      const result = await run(async () => {
        await restockProductAction(repository, restockTarget.id, input);
        setRestockTarget(null);
        toast('Entrada de mercancía aplicada con costo promedio ponderado');
        await reload();
        return true;
      });
      return Boolean(result);
    },
    [reload, repository, restockTarget, run, toast]
  );

  const handleTransferSubmit = useCallback(
    async (input: TransferProductInput): Promise<boolean> => {
      if (!transferTarget) return false;
      const result = await run(async () => {
        await transferProductAction(repository, transferTarget.id, input);
        setTransferTarget(null);
        toast('Traslado entre bodegas registrado en Kardex');
        await reload();
        return true;
      });
      return Boolean(result);
    },
    [reload, repository, run, toast, transferTarget]
  );

  const handleConfirmDelete = useCallback(() => {
    if (!deleteTarget) return;
    void run(async () => {
      await deleteProductAction(repository, deleteTarget.id);
      setDeleteTarget(null);
      toast('Producto eliminado del catálogo');
      await reload();
    });
  }, [deleteTarget, reload, repository, run, toast]);

  const handleCreateRequest = useCallback(
    async (params: { area: string; productId: string; qty: number; notes: string }): Promise<boolean> => {
      const result = await run(async () => {
        await createSupplyRequestAction(repository, {
          ...params,
          products: state.products,
        });
        setRequestStudioOpen(false);
        toast('Solicitud interna de insumos registrada');
        await reload();
        return true;
      });
      return Boolean(result);
    },
    [reload, repository, run, state.products, toast]
  );

  const exportInventoryCsv = useCallback(() => {
    downloadCsvUtf8(
      'inventario_valorizado.csv',
      INVENTORY_CSV_HEADERS,
      buildInventoryCsvRows(state.products)
    );
  }, [state.products]);

  return {
    busy,
    currentTab,
    state,
    suppliers,
    metrics,
    valuationSegments,
    inventoryPrintPayload,
    productStudioOpen,
    setProductStudioOpen,
    requestStudioOpen,
    setRequestStudioOpen,
    whModalOpen,
    setWhModalOpen,
    restockTarget,
    setRestockTarget,
    transferTarget,
    setTransferTarget,
    deleteTarget,
    setDeleteTarget,
    selectedWarehouseId,
    setSelectedWarehouseId,
    defaultReqProductId,
    handleCreateProduct,
    handleDelta,
    handleCreateWarehouse,
    handleRestockSubmit,
    handleTransferSubmit,
    handleConfirmDelete,
    handleCreateRequest,
    exportInventoryCsv,
  };
}
