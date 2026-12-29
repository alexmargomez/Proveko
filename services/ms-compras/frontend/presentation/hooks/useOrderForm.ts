import { useCallback, useRef, useState } from 'react';
import type { ComprasActions } from '../../application/actions';
import type {
  InventoryProductItem,
  InventoryWarehouseItem,
  OrderStudioType,
  Supplier,
} from '../../domain/models';
import { computeOrderPreviewTotal } from '../../domain/rules';

export interface UseOrderFormParams {
  readonly actions: ComprasActions;
  readonly run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  readonly toast: (msg: string) => void;
  readonly inventoryEnabled: boolean;
}

export const useOrderForm = ({
  actions,
  run,
  toast,
  inventoryEnabled,
}: UseOrderFormParams) => {
  const [orderStudioOpen, setOrderStudioOpen] = useState(false);
  const [orderStudioType, setOrderStudioType] = useState<OrderStudioType>('ABASTECIMIENTO');
  const [creditTerm, setCreditTerm] = useState('30 días');
  const [costCenterNote, setCostCenterNote] = useState('Operación Principal');

  const [supplierId, setSupplierId] = useState('');
  const [productId, setProductId] = useState('');
  const [manualProductCode, setManualProductCode] = useState('');
  const [manualProductName, setManualProductName] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [manualWarehouseName, setManualWarehouseName] = useState('Bodega Principal');
  const [qty, setQty] = useState('10');
  const [unitCost, setUnitCost] = useState('25000');

  const productIdRef = useRef(productId);
  productIdRef.current = productId;

  const syncSuppliersSelection = useCallback((supList: readonly Supplier[]) => {
    setSupplierId((prev) => (prev && supList.some((s) => s.id === prev) ? prev : supList[0]?.id || ''));
  }, []);

  const syncLookupsSelection = useCallback(
    (prdList: readonly InventoryProductItem[], whList: readonly InventoryWarehouseItem[]) => {
      setWarehouseId((prev) => (prev && whList.some((w) => w.id === prev) ? prev : whList[0]?.id || ''));
      const currentProd = productIdRef.current;
      const nextProd =
        currentProd && prdList.some((p) => p.id === currentProd) ? currentProd : prdList[0]?.id || '';
      setProductId(nextProd);
      const match = prdList.find((p) => p.id === nextProd);
      if (match && match.costPrice > 0) {
        setUnitCost(String(match.costPrice));
      }
    },
    []
  );

  const selectProduct = useCallback(
    (
      newProdId: string,
      invProducts: readonly InventoryProductItem[],
      invWarehouses: readonly InventoryWarehouseItem[]
    ) => {
      setProductId(newProdId);
      const found = invProducts.find((p) => p.id === newProdId);
      if (found) {
        if (found.costPrice > 0) {
          setUnitCost(String(found.costPrice));
        }
        if (found.warehouseId && invWarehouses.some((w) => w.id === found.warehouseId)) {
          setWarehouseId(found.warehouseId);
        }
      }
    },
    []
  );

  const openOrderStudioForSupplier = useCallback((id: string) => {
    setSupplierId(id);
    setOrderStudioOpen(true);
  }, []);

  const submitOrder = useCallback(
    (
      e: React.FormEvent,
      invProducts: readonly InventoryProductItem[],
      invWarehouses: readonly InventoryWarehouseItem[],
      reload: () => Promise<void>
    ) => {
      e.preventDefault();
      const useCatalogMode = inventoryEnabled && invProducts.length > 0;
      void run(async () => {
        const result = await actions.submitPurchaseOrder({
          supplierId,
          productId,
          manualProductCode,
          manualProductName,
          warehouseId,
          manualWarehouseName,
          qty,
          unitCost,
          orderStudioType,
          creditTerm,
          costCenterNote,
          useCatalogMode,
          invProducts,
          invWarehouses,
        });
        if (!result.ok) {
          toast(result.error);
          return;
        }
        toast(
          useCatalogMode
            ? 'Orden de compra emitida y existencias actualizadas en almacén.'
            : 'Orden de compra registrada correctamente.'
        );
        setQty('10');
        setManualProductName('');
        setManualProductCode('');
        setOrderStudioOpen(false);
        await reload();
      });
    },
    [
      actions,
      costCenterNote,
      creditTerm,
      inventoryEnabled,
      manualProductCode,
      manualProductName,
      manualWarehouseName,
      orderStudioType,
      productId,
      qty,
      run,
      supplierId,
      toast,
      unitCost,
      warehouseId,
    ]
  );

  const previewTotalOrder = computeOrderPreviewTotal(qty, unitCost);

  return {
    orderStudioOpen,
    setOrderStudioOpen,
    orderStudioType,
    setOrderStudioType,
    creditTerm,
    setCreditTerm,
    costCenterNote,
    setCostCenterNote,
    supplierId,
    setSupplierId,
    productId,
    setProductId,
    manualProductCode,
    setManualProductCode,
    manualProductName,
    setManualProductName,
    warehouseId,
    setWarehouseId,
    manualWarehouseName,
    setManualWarehouseName,
    qty,
    setQty,
    unitCost,
    setUnitCost,
    previewTotalOrder,
    syncSuppliersSelection,
    syncLookupsSelection,
    selectProduct,
    openOrderStudioForSupplier,
    submitOrder,
  };
};
