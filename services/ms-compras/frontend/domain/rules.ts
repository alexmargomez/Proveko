import {
  VALID_COMPRAS_MODULES,
  type CreateOrderInput,
  type CreateSupplierInput,
  type OrderDraftInput,
  type OrderSummary,
  type PurchaseOrder,
  type Supplier,
  type SupplierFormValues,
  type SupplierOrderStat,
  type SupplierStudioType,
} from './models';

export const isOrderCreditCxP = (ord: PurchaseOrder): boolean =>
  /cxp|cr[eé]dito|plazo|pendiente/i.test(
    `${ord.warehouseName || ''} ${ord.status || ''} ${ord.productName || ''}`
  );

export const resolveActiveTab = (
  activeModuleKey: string,
  hasModule: (moduleKey: string) => boolean
): string => {
  if (VALID_COMPRAS_MODULES.includes(activeModuleKey) && hasModule(activeModuleKey)) {
    return activeModuleKey;
  }
  return VALID_COMPRAS_MODULES.find((m) => hasModule(m)) || 'ordenes_compra';
};

export const computeOrderSummary = (orders: readonly PurchaseOrder[]): OrderSummary => {
  let contadoTotal = 0;
  let cxpTotal = 0;
  let contadoCount = 0;
  let cxpCount = 0;

  for (const ord of orders) {
    const val = Number(ord.totalCost) || 0;
    if (isOrderCreditCxP(ord)) {
      cxpTotal += val;
      cxpCount += 1;
    } else {
      contadoTotal += val;
      contadoCount += 1;
    }
  }

  return {
    total: contadoTotal + cxpTotal,
    contadoTotal,
    cxpTotal,
    contadoCount,
    cxpCount,
  };
};

export const computeSupplierOrderStats = (
  orders: readonly PurchaseOrder[]
): Map<string, SupplierOrderStat> => {
  const map = new Map<string, SupplierOrderStat>();
  for (const ord of orders) {
    const prev = map.get(ord.supplierId) || { count: 0, volume: 0, cxpVolume: 0 };
    const amt = Number(ord.totalCost) || 0;
    prev.count += 1;
    prev.volume += amt;
    if (isOrderCreditCxP(ord)) {
      prev.cxpVolume += amt;
    }
    map.set(ord.supplierId, prev);
  }
  return map;
};

export const filterSuppliers = (
  suppliers: readonly Supplier[],
  stats: Map<string, SupplierOrderStat>,
  pill: string,
  search: string
): Supplier[] => {
  const q = search.trim().toLowerCase();
  return suppliers.filter((s) => {
    const st = stats.get(s.id);
    if (pill === 'WITH_ORDERS' && (!st || st.count === 0)) return false;
    if (pill === 'WITH_CXP' && (!st || st.cxpVolume <= 0)) return false;
    if (!q) return true;
    return (
      s.code.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.nit.toLowerCase().includes(q) ||
      (s.city || '').toLowerCase().includes(q)
    );
  });
};

export const filterOrders = (
  orders: readonly PurchaseOrder[],
  supplierFilter: string,
  pill: string,
  search: string
): PurchaseOrder[] => {
  const q = search.trim().toLowerCase();
  return orders.filter((ord) => {
    if (supplierFilter && ord.supplierId !== supplierFilter) return false;
    const isCxP = isOrderCreditCxP(ord);
    if (pill === 'CONTADO' && isCxP) return false;
    if (pill === 'CXP' && !isCxP) return false;
    if (!q) return true;
    return (
      ord.code.toLowerCase().includes(q) ||
      ord.supplierName.toLowerCase().includes(q) ||
      (ord.supplierNit || '').toLowerCase().includes(q) ||
      ord.productName.toLowerCase().includes(q) ||
      (ord.productCode || '').toLowerCase().includes(q)
    );
  });
};

export const computeOrderPreviewTotal = (qty: string, unitCost: string): number =>
  Math.max(0, (Number(qty) || 0) * (Number(unitCost) || 0));

export const getSupplierCategoryLabel = (type: SupplierStudioType): string => {
  if (type === 'IMPORTADOR') return 'Importador Especializado';
  if (type === 'INSUMOS') return 'Aliado de Insumos';
  return 'Mayorista Nacional';
};

export const validateAndBuildSupplierInput = (
  form: SupplierFormValues
): { readonly ok: true; readonly input: CreateSupplierInput } | { readonly ok: false; readonly error: string } => {
  if (!form.nit.trim() || !form.name.trim()) {
    return { ok: false, error: 'Ingresa el NIT y la razón social del proveedor.' };
  }
  return {
    ok: true,
    input: {
      nit: form.nit.trim(),
      name: form.name.trim(),
      city: form.city.trim() || 'Bogotá D.C.',
      phone: form.phone.trim(),
      email: form.email.trim(),
    },
  };
};

export const validateAndBuildOrderInput = (
  draft: OrderDraftInput
): { readonly ok: true; readonly input: CreateOrderInput } | { readonly ok: false; readonly error: string } => {
  const numQty = Number(draft.qty || 0);
  const numCost = Number(draft.unitCost || 0);

  if (!draft.supplierId) {
    return { ok: false, error: 'Selecciona un proveedor autorizado.' };
  }
  if (!Number.isFinite(numQty) || numQty <= 0 || !Number.isFinite(numCost) || numCost <= 0) {
    return { ok: false, error: 'La cantidad y el costo unitario deben ser mayores a cero.' };
  }

  const selectedProd = draft.invProducts.find((p) => p.id === draft.productId);
  const selectedWh = draft.invWarehouses.find((w) => w.id === draft.warehouseId);

  const resolvedProductId = draft.useCatalogMode ? selectedProd?.id || '' : draft.manualProductCode.trim();
  const resolvedProductCode = draft.useCatalogMode
    ? selectedProd?.code || ''
    : draft.manualProductCode.trim() || (draft.orderStudioType === 'INSUMOS_GASTO' ? 'GAS' : 'INS');
  const resolvedProductName = draft.useCatalogMode ? selectedProd?.name || '' : draft.manualProductName.trim();
  const resolvedWhId = draft.invWarehouses.length > 0 ? selectedWh?.id || '' : '';
  const baseWhName =
    draft.invWarehouses.length > 0
      ? selectedWh?.name || 'Bodega Principal'
      : draft.manualWarehouseName.trim() || 'Bodega Principal';

  const resolvedWhName =
    draft.orderStudioType === 'CREDITO_CXP'
      ? `${baseWhName} · Crédito CxP (${draft.creditTerm})`
      : draft.orderStudioType === 'INSUMOS_GASTO'
      ? `${baseWhName} · Insumos (${draft.costCenterNote.trim() || 'Operación'})`
      : baseWhName;

  if (!resolvedProductName) {
    return { ok: false, error: 'Selecciona un producto o ingresa la descripción del artículo.' };
  }

  return {
    ok: true,
    input: {
      supplierId: draft.supplierId,
      productId: resolvedProductId,
      productCode: resolvedProductCode,
      productName: resolvedProductName,
      warehouseId: resolvedWhId,
      warehouseName: resolvedWhName,
      qty: numQty,
      unitCost: numCost,
    },
  };
};
