export interface Warehouse {
  id: string;
  code: string;
  name: string;
  location: string;
  manager: string;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  warehouseId: string;
  warehouseName: string;
  supplierId: string;
  supplierName: string;
  costPrice: number;
  salePrice: number;
  taxPct: number;
  stock: number;
  minStock: number;
  lotCode: string;
  expiryDate: string;
}

export interface KardexMovement {
  id: string;
  date: string;
  type: string;
  productId: string;
  productCode: string;
  productName: string;
  warehouseName: string;
  qty: number;
  unitCost: number;
  balanceAfter: number;
  reference: string;
}

export interface SupplyRequest {
  id: string;
  code: string;
  date: string;
  area: string;
  productId: string;
  productName: string;
  qty: number;
  status: string;
  notes: string;
}

export interface SupplierRef {
  id: string;
  name: string;
}

export interface InventoryState {
  ok: boolean;
  nextProductCode: string;
  nextWarehouseCode: string;
  nextRequestCode: string;
  products: Product[];
  warehouses: Warehouse[];
  kardex: KardexMovement[];
  requests: SupplyRequest[];
}

export type ProductStudioNature = 'FISICO' | 'INSUMO' | 'KIT';
export type RequestStudioOrigin = 'OPERACIONES' | 'MANTENIMIENTO' | 'SEDES';
export type KardexKind = 'IN' | 'OUT' | 'TRANSFER';
export type DisplayMode = 'board' | 'table';

export interface StudioOption {
  key: string;
  icon: string;
  title: string;
  description: string;
  badge: string;
}

export interface InventoryMetrics {
  costVal: number;
  saleVal: number;
  lowCount: number;
  optimalCount: number;
  reorderCount: number;
  outCount: number;
  optimalCost: number;
  riskCost: number;
}

export interface ValuationSegment {
  label: string;
  value: number;
  displayValue: string;
  color: string;
}

export interface CreateProductInput {
  name: string;
  category: string;
  warehouseId: string;
  supplierId: string;
  supplierName: string;
  costPrice: number;
  salePrice: number;
  taxPct: number;
  stock: number;
  minStock: number;
  lotCode: string;
  expiryDate: string;
}

export interface CreateWarehouseInput {
  name: string;
  location: string;
  manager: string;
}

export interface RestockProductInput {
  qty: number;
  unitCost: number;
  lotCode: string;
  expiryDate: string;
}

export interface TransferProductInput {
  targetWarehouseId: string;
  qty: number;
  note: string;
}

export interface CreateSupplyRequestInput {
  area: string;
  productId: string;
  productName: string;
  qty: number;
  notes: string;
}

export const EMPTY_INVENTORY_STATE: InventoryState = {
  ok: true,
  nextProductCode: 'PRD-1011',
  nextWarehouseCode: 'BOD-11',
  nextRequestCode: 'REQ-501',
  products: [],
  warehouses: [],
  kardex: [],
  requests: [],
};

export const PRODUCT_NATURE_OPTIONS: StudioOption[] = [
  {
    key: 'FISICO',
    icon: '📦',
    title: 'Producto Físico Inventariable',
    description:
      'Mercancía para comercialización con control de existencias, costo ponderado, lote y vencimiento.',
    badge: 'Comercial',
  },
  {
    key: 'INSUMO',
    icon: '🧪',
    title: 'Insumo Operativo Interno',
    description:
      'Material o suministro de consumo interno para áreas de producción, taller, cocina o atención.',
    badge: 'Consumo',
  },
  {
    key: 'KIT',
    icon: '🛠️',
    title: 'Referencia / Kit Comercial',
    description:
      'Presentación compuesta o referencia empaquetada con tarifa de venta y margen objetivo.',
    badge: 'Kit',
  },
];

export const REQUEST_ORIGIN_OPTIONS: StudioOption[] = [
  {
    key: 'OPERACIONES',
    icon: '⚙️',
    title: 'Operaciones y Planta',
    description:
      'Despacho inmediato de materias primas e insumos para líneas operativas activas.',
    badge: 'Prioritario',
  },
  {
    key: 'MANTENIMIENTO',
    icon: '🛠️',
    title: 'Taller y Mantenimiento',
    description: 'Solicitud de repuestos, lubricantes o herramientas para órdenes técnicas.',
    badge: 'Técnico',
  },
  {
    key: 'SEDES',
    icon: '🏢',
    title: 'Administración y Sedes',
    description:
      'Dotación operativa, papelería corporativa o suministros para puntos de atención.',
    badge: 'Interno',
  },
];

export const WAREHOUSE_SWATCHES = [
  '#0284c7',
  '#10b981',
  '#8b5cf6',
  '#f59e0b',
  '#ec4899',
  '#0f172a',
] as const;
