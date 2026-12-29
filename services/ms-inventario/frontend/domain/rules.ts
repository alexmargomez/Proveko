import {
  InventoryMetrics,
  KardexKind,
  KardexMovement,
  Product,
  SupplyRequest,
  ValuationSegment,
  Warehouse,
  WAREHOUSE_SWATCHES,
} from './models';

export const INVENTORY_CSV_HEADERS: string[] = [
  'SKU',
  'Producto',
  'Categoría',
  'Bodega',
  'Stock',
  'Stock Mínimo',
  'Costo Unitario',
  'Precio Venta',
  'Valor Costo Total',
];

export function computeInventoryMetrics(products: readonly Product[]): InventoryMetrics {
  let costVal = 0;
  let saleVal = 0;
  let lowCount = 0;
  let optimalCount = 0;
  let reorderCount = 0;
  let outCount = 0;
  let optimalCost = 0;
  let riskCost = 0;

  for (const p of products) {
    const lineCost = Math.max(0, p.stock) * p.costPrice;
    costVal += lineCost;
    saleVal += Math.max(0, p.stock) * p.salePrice;
    if (p.stock <= p.minStock) {
      lowCount += 1;
      riskCost += lineCost;
    } else {
      optimalCost += lineCost;
    }
    if (p.stock <= 0) {
      outCount += 1;
    } else if (p.stock <= p.minStock) {
      reorderCount += 1;
    } else {
      optimalCount += 1;
    }
  }

  return { costVal, saleVal, lowCount, optimalCount, reorderCount, outCount, optimalCost, riskCost };
}

export function buildValuationSegments(
  warehouses: readonly Warehouse[],
  products: readonly Product[],
  metrics: InventoryMetrics,
  formatCurrency: (amount: number) => string
): ValuationSegment[] {
  if (warehouses.length > 1) {
    return warehouses.map((w, idx) => {
      const whVal = products
        .filter((p) => p.warehouseId === w.id)
        .reduce((acc, p) => acc + Math.max(0, p.stock) * p.costPrice, 0);
      return {
        label: w.name,
        value: whVal,
        displayValue: formatCurrency(whVal),
        color: WAREHOUSE_SWATCHES[idx % WAREHOUSE_SWATCHES.length],
      };
    });
  }

  return [
    {
      label: 'Valorizado en Stock Óptimo',
      value: metrics.optimalCost,
      displayValue: formatCurrency(metrics.optimalCost),
      color: '#10b981',
    },
    {
      label: 'Valorizado en Nivel de Reorden',
      value: metrics.riskCost,
      displayValue: formatCurrency(metrics.riskCost),
      color: '#f59e0b',
    },
  ];
}

export function filterProducts(
  products: readonly Product[],
  warehouseFilter: string,
  pill: string,
  search: string
): Product[] {
  const q = search.trim().toLowerCase();
  return products.filter((p) => {
    if (warehouseFilter && p.warehouseId !== warehouseFilter) return false;
    if (pill === 'OPTIMAL' && p.stock <= p.minStock) return false;
    if (pill === 'REORDER' && !(p.stock > 0 && p.stock <= p.minStock)) return false;
    if (pill === 'OUT' && p.stock > 0) return false;
    if (!q) return true;
    return (
      p.code.toLowerCase().includes(q) ||
      p.name.toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q) ||
      (p.lotCode || '').toLowerCase().includes(q)
    );
  });
}

export function classifyKardex(typeStr: string): KardexKind {
  const t = (typeStr || '').toLowerCase();
  if (t.includes('traslad') || t.includes('transfer')) return 'TRANSFER';
  if (
    t.includes('salid') ||
    t.includes('venta') ||
    t.includes('despach') ||
    t.includes('consum') ||
    t.includes('baja')
  ) {
    return 'OUT';
  }
  return 'IN';
}

export function countKardexByKind(kardex: readonly KardexMovement[]): {
  inCount: number;
  outCount: number;
  transferCount: number;
} {
  let inCount = 0;
  let outCount = 0;
  let transferCount = 0;
  for (const item of kardex) {
    const kind = classifyKardex(item.type);
    if (kind === 'IN') inCount += 1;
    else if (kind === 'OUT') outCount += 1;
    else transferCount += 1;
  }
  return { inCount, outCount, transferCount };
}

export function filterKardex(
  kardex: readonly KardexMovement[],
  pill: string,
  search: string
): KardexMovement[] {
  const q = search.trim().toLowerCase();
  return kardex.filter((k) => {
    const kind = classifyKardex(k.type);
    if (pill !== 'ALL' && kind !== pill) return false;
    if (!q) return true;
    return (
      k.productCode.toLowerCase().includes(q) ||
      k.productName.toLowerCase().includes(q) ||
      k.type.toLowerCase().includes(q) ||
      (k.reference || '').toLowerCase().includes(q)
    );
  });
}

export function isPendingRequestStatus(status: string): boolean {
  const st = (status || '').toLowerCase();
  return st.includes('pend') || st.includes('solicit') || st.includes('abiert');
}

export function filterRequests(
  requests: readonly SupplyRequest[],
  pill: string,
  search: string
): SupplyRequest[] {
  const q = search.trim().toLowerCase();
  return requests.filter((r) => {
    const isPending = isPendingRequestStatus(r.status);
    if (pill === 'PENDING' && !isPending) return false;
    if (pill === 'DONE' && isPending) return false;
    if (!q) return true;
    return (
      r.code.toLowerCase().includes(q) ||
      r.area.toLowerCase().includes(q) ||
      r.productName.toLowerCase().includes(q)
    );
  });
}

export function computePreviewMarginPct(costPrice: number, salePrice: number): number {
  if (salePrice <= 0) return 0;
  return Math.max(0, Math.min(100, ((salePrice - costPrice) / salePrice) * 100));
}

export function computeProductStockView(product: Product): {
  isOut: boolean;
  isLow: boolean;
  stockPct: number;
  barTone: 'emerald' | 'amber' | 'rose';
} {
  const isOut = product.stock <= 0;
  const isLow = product.stock > 0 && product.stock <= product.minStock;
  const targetMax = Math.max(product.minStock * 2, 10);
  const stockPct = isOut ? 0 : Math.min(100, (product.stock / targetMax) * 100);
  const barTone: 'emerald' | 'amber' | 'rose' = isOut ? 'rose' : isLow ? 'amber' : 'emerald';
  return { isOut, isLow, stockPct, barTone };
}

export function computeWarehouseStats(
  warehouse: Warehouse,
  products: readonly Product[],
  totalCostVal: number
): { skuCount: number; units: number; value: number; sharePct: number } {
  let skuCount = 0;
  let units = 0;
  let value = 0;
  for (const p of products) {
    if (p.warehouseId !== warehouse.id) continue;
    skuCount += 1;
    const positiveStock = Math.max(0, p.stock);
    units += positiveStock;
    value += positiveStock * p.costPrice;
  }
  const sharePct = totalCostVal > 0 ? (value / totalCostVal) * 100 : 0;
  return { skuCount, units, value, sharePct };
}

export function buildInventoryPrintPayload(
  nextProductCode: string,
  products: readonly Product[],
  totalCostVal: number
): Record<string, unknown> {
  return {
    document_type: 'INFORME DE INVENTARIO VALORIZADO',
    document_number: nextProductCode,
    customer_name: 'Control Interno de Almacén',
    items: products.map((p) => ({
      code: p.code,
      description: `${p.name} (${p.warehouseName})`,
      quantity: p.stock,
      unit_price: p.costPrice,
      tax_pct: p.taxPct,
      subtotal: p.stock * p.costPrice,
    })),
    subtotal: totalCostVal,
    grand_total: totalCostVal,
  };
}

export function buildInventoryCsvRows(
  products: readonly Product[]
): (readonly (string | number)[])[] {
  return products.map((p) => [
    p.code,
    p.name,
    p.category,
    p.warehouseName,
    p.stock,
    p.minStock,
    p.costPrice,
    p.salePrice,
    p.stock * p.costPrice,
  ]);
}
