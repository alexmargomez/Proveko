export interface Supplier {
  readonly id: string;
  readonly code: string;
  readonly nit: string;
  readonly name: string;
  readonly city: string;
  readonly phone: string;
  readonly email: string;
  readonly createdAt: string;
}

export interface PurchaseOrder {
  readonly id: string;
  readonly code: string;
  readonly supplierId: string;
  readonly supplierCode: string;
  readonly supplierName: string;
  readonly supplierNit: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly warehouseId: string;
  readonly warehouseName: string;
  readonly qty: number;
  readonly unitCost: number;
  readonly totalCost: number;
  readonly inventorySynced: boolean;
  readonly status: string;
  readonly createdBy: string;
  readonly createdAt: string;
}

export interface InventoryProductItem {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly stock: number;
  readonly costPrice: number;
  readonly warehouseId?: string;
}

export interface InventoryWarehouseItem {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly city?: string;
}

export interface ComprasSnapshot {
  readonly nextSupplierCode: string;
  readonly nextOrderCode: string;
  readonly suppliers: Supplier[];
  readonly orders: PurchaseOrder[];
}

export interface ComprasLookups {
  readonly products: InventoryProductItem[];
  readonly warehouses: InventoryWarehouseItem[];
}

export interface CreateSupplierInput {
  readonly nit: string;
  readonly name: string;
  readonly city: string;
  readonly phone: string;
  readonly email: string;
}

export interface CreateOrderInput {
  readonly supplierId: string;
  readonly productId: string;
  readonly productCode: string;
  readonly productName: string;
  readonly warehouseId: string;
  readonly warehouseName: string;
  readonly qty: number;
  readonly unitCost: number;
}

export type OrderStudioType = 'ABASTECIMIENTO' | 'INSUMOS_GASTO' | 'CREDITO_CXP';
export type SupplierStudioType = 'MAYORISTA' | 'IMPORTADOR' | 'INSUMOS';
export type DisplayMode = 'board' | 'table';

export interface StudioOption {
  readonly key: string;
  readonly icon: string;
  readonly title: string;
  readonly description: string;
  readonly badge: string;
}

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export interface OrderSummary {
  readonly total: number;
  readonly contadoTotal: number;
  readonly cxpTotal: number;
  readonly contadoCount: number;
  readonly cxpCount: number;
}

export interface SupplierOrderStat {
  count: number;
  volume: number;
  cxpVolume: number;
}

export interface SupplierFormValues {
  readonly nit: string;
  readonly name: string;
  readonly city: string;
  readonly phone: string;
  readonly email: string;
}

export interface OrderDraftInput {
  readonly supplierId: string;
  readonly productId: string;
  readonly manualProductCode: string;
  readonly manualProductName: string;
  readonly warehouseId: string;
  readonly manualWarehouseName: string;
  readonly qty: string;
  readonly unitCost: string;
  readonly orderStudioType: OrderStudioType;
  readonly creditTerm: string;
  readonly costCenterNote: string;
  readonly useCatalogMode: boolean;
  readonly invProducts: readonly InventoryProductItem[];
  readonly invWarehouses: readonly InventoryWarehouseItem[];
}

export const DEFAULT_NEXT_SUPPLIER_CODE = 'PRV-203';
export const DEFAULT_NEXT_ORDER_CODE = 'OC-802';
export const VALID_COMPRAS_MODULES: readonly string[] = ['directorio_proveedores', 'ordenes_compra'];

export const ORDER_STUDIO_OPTIONS: StudioOption[] = [
  {
    key: 'ABASTECIMIENTO',
    icon: '📥',
    title: 'Abastecimiento de Inventario',
    description: 'Compra de mercancía de contado con ingreso inmediato a bodega y recálculo de costo promedio.',
    badge: 'Contado + Kardex',
  },
  {
    key: 'INSUMOS_GASTO',
    icon: '🧾',
    title: 'Compra de Insumos / Gasto',
    description: 'Adquisición de suministros internos, materiales operativos o elementos de dotación.',
    badge: 'Operativo',
  },
  {
    key: 'CREDITO_CXP',
    icon: '🏦',
    title: 'Orden Corporativa a Crédito CxP',
    description: 'Orden de abastecimiento con plazo financiero pactado ante proveedor y obligación CxP.',
    badge: 'Crédito CxP',
  },
];

export const SUPPLIER_STUDIO_OPTIONS: StudioOption[] = [
  {
    key: 'MAYORISTA',
    icon: '🏭',
    title: 'Proveedor Mayorista Nacional',
    description: 'Fabricante o distribuidor local homologado para suministro recurrente de inventario.',
    badge: 'Nacional',
  },
  {
    key: 'IMPORTADOR',
    icon: '🚢',
    title: 'Importador / Marca Especializada',
    description: 'Comercializador mayorista de líneas técnicas, repuestos originales o equipamiento.',
    badge: 'Especializado',
  },
  {
    key: 'INSUMOS',
    icon: '🛠️',
    title: 'Aliado de Insumos y Dotación',
    description: 'Proveedor de consumibles operativos, empaques, papelería o servicios conexos.',
    badge: 'Insumos',
  },
];

export const CREDIT_TERM_OPTIONS: SelectOption[] = [
  { value: '15 días', label: 'Plazo Corporativo 15 días' },
  { value: '30 días', label: 'Plazo Corporativo 30 días' },
  { value: '45 días', label: 'Plazo Corporativo 45 días' },
  { value: '60 días', label: 'Plazo Corporativo 60 días' },
];
