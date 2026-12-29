import type { DiningTable, MenuItem, OrderHistoryRecord, WaiterRecord } from './models';
import {
  formatHistoryDateTime,
  normalizeChannel,
  resolveChannel,
  resolveStage,
} from './rules';

export interface CsvExportSpec {
  filename: string;
  headers: string[];
  rows: Array<Array<string | number>>;
}

export function buildComandaPrintPayload(
  tbl: DiningTable,
  forKitchen: boolean
): Record<string, unknown> {
  const ch = resolveChannel(tbl);
  return {
    document_type: 'COMANDA',
    layout_variant: 'tirilla_80mm',
    document_number: `${forKitchen ? 'COC' : 'PRE'}-${(tbl.orderCode || tbl.id)
      .replace('#', '')
      .toUpperCase()}`,
    issue_date: new Date().toISOString().slice(0, 16).replace('T', ' '),
    customer_name: tbl.customerName
      ? `${tbl.customerName} (${tbl.name})`
      : `${tbl.name} — ${tbl.zone}`,
    extra_fields: {
      Comanda: tbl.orderCode || tbl.id.toUpperCase(),
      Canal: ch,
      Ubicacion: ch === 'MESA' ? `${tbl.name} · ${tbl.zone}` : tbl.deliveryAddress || tbl.zone,
      Responsable: tbl.waiter || 'Turno General',
      Etapa: resolveStage(tbl),
    },
    items: (tbl.items || []).map((it, idx) => ({
      code: `P-${idx + 1}`,
      description: it.note ? `${it.name} [Nota: ${it.note}]` : it.name,
      quantity: it.qty,
      unit_price: forKitchen ? 0 : it.price,
      subtotal: forKitchen ? 0 : it.qty * it.price,
    })),
    subtotal: forKitchen ? 0 : tbl.total,
    grand_total: forKitchen ? 0 : tbl.total,
    notes: forKitchen
      ? 'COMANDA DE PREPARACIÓN COCINA Y BARRA'
      : 'PRECUENTA INFORMATIVA — Solicite su factura electrónica en Caja POS.',
  };
}

export function buildHistoryComandaPrintPayload(
  rec: OrderHistoryRecord
): Record<string, unknown> {
  const ch = normalizeChannel(rec.channel);
  return {
    document_type: 'COMANDA',
    layout_variant: 'tirilla_80mm',
    document_number: `${rec.orderCode || rec.id.toUpperCase()} · ${rec.invoiceNumber}`,
    issue_date: formatHistoryDateTime(rec.closedAt),
    customer_name: rec.customerName
      ? `${rec.customerName} (${rec.tableName})`
      : `${rec.tableName} — ${rec.zone}`,
    extra_fields: {
      Comanda: rec.orderCode || rec.id.toUpperCase(),
      Factura_Asociada: rec.invoiceNumber || 'FACTURADA',
      Canal: ch,
      Ubicacion: ch === 'MESA' ? `${rec.tableName} · ${rec.zone}` : rec.deliveryAddress || rec.zone,
      Mesero: rec.waiter || 'Turno General',
      Apertura: formatHistoryDateTime(rec.openedAt),
      Cierre_Liquidacion: formatHistoryDateTime(rec.closedAt),
    },
    items: (rec.items || []).map((it, idx) => ({
      code: `P-${idx + 1}`,
      description: it.note ? `${it.name} [Nota: ${it.note}]` : it.name,
      quantity: it.qty,
      unit_price: it.price,
      subtotal: it.qty * it.price,
    })),
    subtotal: rec.total,
    grand_total: rec.total,
    notes: `COMANDA HISTÓRICA LIQUIDADA EN ${rec.invoiceNumber || 'CAJA POS'} — Copia de trazabilidad operativa.`,
  };
}

export function buildLiveOrdersCsv(tables: DiningTable[]): CsvExportSpec {
  return {
    filename: 'comandas_operacion_en_vivo.csv',
    headers: [
      'Código',
      'Canal',
      'Mesa / Orden',
      'Cliente',
      'Zona / Entrega',
      'Mesero / Despacho',
      'Etapa',
      'Platos',
      'Total COP',
    ],
    rows: tables.map((t) => [
      t.orderCode || '—',
      resolveChannel(t),
      t.name,
      t.customerName || '—',
      t.deliveryAddress || t.zone,
      t.waiter || '—',
      resolveStage(t),
      (t.items || []).length,
      t.total,
    ]),
  };
}

export function buildTablesCatalogCsv(tables: DiningTable[]): CsvExportSpec {
  return {
    filename: 'catalogo_mesas.csv',
    headers: ['Código', 'Mesa', 'Ambiente', 'Capacidad', 'Mesero Asignado', 'Estado', 'Consumo Actual'],
    rows: tables.map((t) => [
      t.id.toUpperCase(),
      t.name,
      t.zone,
      t.guests && t.guests > 0 ? t.guests : 4,
      t.waiter || 'Sin asignar',
      resolveStage(t) === 'LIBRE' ? 'Disponible' : 'Ocupada',
      t.total,
    ]),
  };
}

export function buildMenuServicesCsv(menuItems: MenuItem[]): CsvExportSpec {
  return {
    filename: 'carta_y_servicios.csv',
    headers: ['Código', 'Nombre', 'Categoría', 'Impuesto %', 'Precio Venta COP', 'Origen'],
    rows: menuItems.map((m) => [
      m.code,
      m.name,
      m.category,
      m.taxPct,
      m.salePrice,
      m.fromInventory ? 'Inventario Bodega' : 'Carta Gastronómica',
    ]),
  };
}

export function buildWaitersCsv(waiters: WaiterRecord[]): CsvExportSpec {
  return {
    filename: 'directorio_meseros.csv',
    headers: ['Código', 'Nombre Completo', 'Documento', 'Teléfono', 'Ambiente Base', 'Turno', 'Estado'],
    rows: waiters.map((w) => [
      w.code,
      w.fullName,
      w.docId || '—',
      w.phone || '—',
      w.zone,
      w.shift,
      w.active ? 'Activo' : 'Inactivo',
    ]),
  };
}

export function buildHistoryCsv(records: OrderHistoryRecord[]): CsvExportSpec {
  return {
    filename: 'historial_trazabilidad_comandas.csv',
    headers: [
      'Fecha Cierre',
      'Apertura',
      'Comanda',
      'Factura POS',
      'Canal',
      'Mesa / Orden',
      'Ambiente / Destino',
      'Cliente',
      'Mesero Responsable',
      'Unidades',
      'Total Liquidado COP',
    ],
    rows: records.map((r) => [
      formatHistoryDateTime(r.closedAt),
      formatHistoryDateTime(r.openedAt),
      r.orderCode || r.id.toUpperCase(),
      r.invoiceNumber || 'FACTURADA',
      normalizeChannel(r.channel),
      r.tableName,
      r.deliveryAddress || r.zone,
      r.customerName || 'Consumidor Salón',
      r.waiter || 'Turno General',
      (r.items || []).reduce((sum, it) => sum + it.qty, 0),
      r.total,
    ]),
  };
}
