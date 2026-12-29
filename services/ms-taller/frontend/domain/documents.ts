import type { SettlementRecord, Vehicle, WorkOrder } from './models';

export type MoneyFormatter = (amount: number) => string;

export function buildOrderPrintPayload(order: WorkOrder): Record<string, unknown> {
  return {
    document_type: 'ORDEN_TALLER',
    layout_variant: 'factura_taller',
    document_number: order.id,
    issue_date: order.createdAt,
    customer_name: order.customerName,
    extra_fields: {
      Placa: order.plate,
      Vehículo: order.vehicleBrand,
      'Kilometraje Ingreso': `${order.currentKm.toLocaleString('es-CO')} km`,
      'Próximo Aceite Sugerido': `${order.nextOilKm.toLocaleString('es-CO')} km`,
      'Especialista Asignado': order.workerName || 'Taller General',
      'Estado Orden': order.status,
    },
    items: [
      {
        code: order.id,
        description: order.serviceDesc,
        quantity: 1,
        unit_price: order.totalEstimated,
        subtotal: order.totalEstimated,
      },
    ],
    subtotal: order.totalEstimated,
    grand_total: order.totalEstimated,
    notes: 'Orden de servicio automotriz. Conserve este comprobante para el retiro del vehículo.',
  };
}

export function buildSettlementPrintPayload(
  st: SettlementRecord,
  formatMoney: MoneyFormatter
): Record<string, unknown> {
  return {
    document_type: 'COMPROBANTE_LIQUIDACION',
    layout_variant: 'carta_membrete',
    document_number: st.id,
    issue_date: st.date,
    customer_name: st.workerName,
    extra_fields: {
      Especialista: st.workerName,
      'Base Mano de Obra': formatMoney(st.grossLabor),
      'Porcentaje Comisión': `${st.commissionPct}%`,
      'Retención Taller': formatMoney(st.companyRetention),
    },
    items: [
      {
        code: st.id,
        description: `Liquidación de comisión técnica (${st.commissionPct}% sobre mano de obra facturada)`,
        quantity: 1,
        unit_price: st.technicianPayout,
        subtotal: st.technicianPayout,
      },
    ],
    subtotal: st.technicianPayout,
    grand_total: st.technicianPayout,
    notes: 'Comprobante de pago de comisiones a especialista técnico.',
  };
}

export function buildPosHandoffPayload(order: WorkOrder): Record<string, unknown> {
  return {
    customerId: order.customerId || undefined,
    customerName: order.customerName,
    vehicleId: order.vehicleId || undefined,
    plate: order.plate,
    currentKm: order.currentKm,
    nextOilKm: order.nextOilKm,
    mechanicId: order.workerId || undefined,
    linkedWorkOrderId: order.id,
    items: [
      {
        kind: 'SERVICIO',
        refId: order.id,
        code: order.id,
        name: `${order.serviceDesc} (Placa ${order.plate})`,
        qty: 1,
        price: order.totalEstimated,
        taxPct: 0,
        workerId: order.workerId,
        workerName: order.workerName,
      },
    ],
  };
}

export function buildOrdersCsvExport(orders: readonly WorkOrder[]): {
  filename: string;
  headers: string[];
  rows: (readonly (string | number)[])[];
} {
  return {
    filename: 'ordenes_taller.csv',
    headers: [
      'Orden',
      'Fecha',
      'Placa',
      'Vehículo',
      'Cliente',
      'Km Ingreso',
      'Próx. Aceite',
      'Técnico',
      'Estado',
      'Estimado',
    ],
    rows: orders.map((o) => [
      o.id,
      o.createdAt,
      o.plate,
      o.vehicleBrand,
      o.customerName,
      o.currentKm,
      o.nextOilKm,
      o.workerName,
      o.status,
      o.totalEstimated,
    ]),
  };
}

export function buildVehiclesCsvExport(vehicles: readonly Vehicle[]): {
  filename: string;
  headers: string[];
  rows: (readonly (string | number)[])[];
} {
  return {
    filename: 'hoja_vida_vehiculos.csv',
    headers: [
      'ID',
      'Placa',
      'Marca / Línea',
      'Tipo',
      'Propietario',
      'Km Actual',
      'Próximo Aceite Km',
      'SOAT',
    ],
    rows: vehicles.map((v) => [
      v.id,
      v.plate,
      v.brand,
      v.vehicleType,
      v.customerName,
      v.currentKm,
      v.nextOilKm,
      v.soatExpiry,
    ]),
  };
}
