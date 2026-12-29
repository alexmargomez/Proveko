import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ComprasActions } from '../../application/actions';
import {
  DEFAULT_NEXT_ORDER_CODE,
  DEFAULT_NEXT_SUPPLIER_CODE,
  type InventoryProductItem,
  type InventoryWarehouseItem,
  type OrderSummary,
  type PurchaseOrder,
  type Supplier,
  type SupplierOrderStat,
} from '../../domain/models';
import { computeOrderSummary, computeSupplierOrderStats } from '../../domain/rules';

export interface SyncCallbacks {
  readonly onSuppliersLoaded: (suppliers: readonly Supplier[]) => void;
  readonly onLookupsLoaded: (
    products: readonly InventoryProductItem[],
    warehouses: readonly InventoryWarehouseItem[]
  ) => void;
}

export interface ComprasDataState {
  readonly nextSupplierCode: string;
  readonly nextOrderCode: string;
  readonly suppliers: Supplier[];
  readonly orders: PurchaseOrder[];
  readonly invProducts: InventoryProductItem[];
  readonly invWarehouses: InventoryWarehouseItem[];
  readonly orderSummary: OrderSummary;
  readonly supplierOrderStats: Map<string, SupplierOrderStat>;
  readonly reload: () => Promise<void>;
}

export const useComprasData = (
  actions: ComprasActions,
  inventoryEnabled: boolean,
  callbacks: SyncCallbacks
): ComprasDataState => {
  const [nextSupplierCode, setNextSupplierCode] = useState(DEFAULT_NEXT_SUPPLIER_CODE);
  const [nextOrderCode, setNextOrderCode] = useState(DEFAULT_NEXT_ORDER_CODE);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [invProducts, setInvProducts] = useState<InventoryProductItem[]>([]);
  const [invWarehouses, setInvWarehouses] = useState<InventoryWarehouseItem[]>([]);

  const callbacksRef = useRef(callbacks);
  callbacksRef.current = callbacks;

  const reload = useCallback(async () => {
    const { snapshot, lookups } = await actions.loadWorkspace(inventoryEnabled);
    if (snapshot) {
      setNextSupplierCode(snapshot.nextSupplierCode);
      setNextOrderCode(snapshot.nextOrderCode);
      setSuppliers(snapshot.suppliers);
      setOrders(snapshot.orders);
      callbacksRef.current.onSuppliersLoaded(snapshot.suppliers);
    }

    setInvProducts(lookups.products);
    setInvWarehouses(lookups.warehouses);
    if (inventoryEnabled) {
      callbacksRef.current.onLookupsLoaded(lookups.products, lookups.warehouses);
    }
  }, [actions, inventoryEnabled]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const orderSummary = useMemo(() => computeOrderSummary(orders), [orders]);
  const supplierOrderStats = useMemo(() => computeSupplierOrderStats(orders), [orders]);

  return {
    nextSupplierCode,
    nextOrderCode,
    suppliers,
    orders,
    invProducts,
    invWarehouses,
    orderSummary,
    supplierOrderStats,
    reload,
  };
};
