import type { PurchaseOrder, Supplier } from './models';
import { isOrderCreditCxP } from './rules';

export const buildOrderPrintPayload = (ord: PurchaseOrder): Record<string, unknown> => ({
  document_type: 'ORDEN DE COMPRA E INGRESO DE MERCANCÍA',
  layout_variant: 'carta_membrete',
  document_number: ord.code,
  issue_date: ord.createdAt,
  customer_name: ord.supplierName,
  customer_nit: ord.supplierNit,
  payment_method: isOrderCreditCxP(ord) ? 'Crédito Proveedor CxP' : 'Orden de Abastecimiento Contado',
  extra_fields: {
    'Código Proveedor': ord.supplierCode,
    'Bodega Destino': ord.warehouseName,
    'Estado Recepción': ord.status,
    'Sincronización Kardex': ord.inventorySynced ? 'Actualización Automática de Bodega' : 'Registro Documental',
  },
  items: [
    {
      code: ord.productCode || 'OC',
      description: ord.productName,
      quantity: ord.qty,
      unit_price: ord.unitCost,
      tax_pct: 0,
      subtotal: ord.totalCost,
    },
  ],
  subtotal: ord.totalCost,
  grand_total: ord.totalCost,
  notes: 'Documento oficial de abastecimiento y recepción de mercancía.',
});

export const buildSupplierPrintPayload = (sup: Supplier): Record<string, unknown> => ({
  document_type: 'FICHA DE HOMOLOGACIÓN DE PROVEEDOR',
  layout_variant: 'carta_membrete',
  document_number: sup.code,
  issue_date: sup.createdAt,
  customer_name: sup.name,
  customer_nit: sup.nit,
  customer_phone: sup.phone,
  customer_address: sup.city,
  items: [
    {
      code: sup.code,
      description: `Proveedor activo — Ciudad: ${sup.city} — Contacto: ${sup.phone || 'N/A'} ${sup.email || ''}`,
      quantity: 1,
      unit_price: 0,
      tax_pct: 0,
      subtotal: 0,
    },
  ],
  grand_total: 0,
});

export const buildSuppliersDirectoryPrintPayload = (
  suppliers: readonly Supplier[],
  ordersCount: number,
  now: Date = new Date()
): Record<string, unknown> => ({
  document_type: 'DIRECTORIO OFICIAL DE PROVEEDORES',
  layout_variant: 'carta_membrete',
  document_number: `DIR-PRV-${now.toISOString().slice(0, 10)}`,
  issue_date: now.toISOString().slice(0, 16).replace('T', ' '),
  customer_name: 'Catálogo Corporativo de Proveedores Homologados',
  extra_fields: {
    'Proveedores Activos': String(suppliers.length),
    'Órdenes Registradas': String(ordersCount),
  },
  items: suppliers.map((s) => ({
    code: s.code,
    description: `${s.name} — NIT: ${s.nit} (${s.city}${s.phone ? ' · Tel: ' + s.phone : ''})`,
    quantity: 1,
    unit_price: 0,
    tax_pct: 0,
    subtotal: 0,
  })),
  grand_total: 0,
  notes: 'Listado vigente de proveedores autorizados.',
});

export const buildOrdersCsvData = (
  orders: readonly PurchaseOrder[],
  now: Date = new Date()
): {
  readonly filename: string;
  readonly headers: string[];
  readonly rows: (readonly (string | number)[])[];
} => ({
  filename: `ordenes_compra_${now.toISOString().slice(0, 10)}.csv`,
  headers: [
    'Orden',
    'Fecha',
    'Codigo Proveedor',
    'Proveedor',
    'NIT',
    'Producto',
    'Bodega / Condición',
    'Cantidad',
    'Costo Unitario',
    'Costo Total',
    'Sincronizado Inventario',
  ],
  rows: orders.map((o) => [
    o.code,
    o.createdAt,
    o.supplierCode,
    o.supplierName,
    o.supplierNit,
    `${o.productCode ? o.productCode + ' - ' : ''}${o.productName}`,
    o.warehouseName,
    o.qty,
    o.unitCost,
    o.totalCost,
    o.inventorySynced ? 'SI' : 'NO',
  ]),
});
