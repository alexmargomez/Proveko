import type { GuestOption, HotelRoom, StayHistoryRecord } from './models';
import { formatStayDateTime } from './rules';

export function buildCheckoutPosPayload(room: HotelRoom): Record<string, unknown> {
  const stayNights = Math.max(1, room.nights || 1);
  const items: Array<Record<string, unknown>> = [
    {
      kind: 'SERVICIO',
      refId: room.id,
      code: room.checkInCode || 'ALOJ',
      name: `Alojamiento ${room.roomNumber} (${room.roomType})`,
      qty: stayNights,
      price: room.nightlyRate,
      taxPct: 19,
    },
  ];
  if (room.extrasTotal > 0) {
    items.push({
      kind: 'SERVICIO',
      refId: `${room.id}-EXT`,
      code: 'EXT-HAB',
      name: `Consumos Adicionales Habitación (${room.roomNumber})`,
      qty: 1,
      price: room.extrasTotal,
      taxPct: 8,
    });
  }
  return {
    customerId: room.guestId || undefined,
    guestName: room.guestName,
    linkedRoomId: room.id,
    roomNumber: room.roomNumber,
    items,
  };
}

export function buildHotelStatementPayload(
  room: HotelRoom,
  customers: readonly GuestOption[]
): Record<string, unknown> {
  const stayNights = Math.max(1, room.nights || 1);
  const lodgingSubtotal = stayNights * room.nightlyRate;
  const grandTotal = lodgingSubtotal + (room.extrasTotal || 0);
  const matchedCustomer = customers.find((c) => c.id === room.guestId);

  const items: Array<Record<string, unknown>> = [
    {
      code: room.checkInCode || 'ALOJ',
      description: `Alojamiento ${room.roomNumber} — ${room.roomType}`,
      quantity: stayNights,
      unit_price: room.nightlyRate,
      subtotal: lodgingSubtotal,
    },
  ];

  if (room.charges && room.charges.length > 0) {
    room.charges.forEach((ch, idx) => {
      items.push({
        code: `EXT-${idx + 1}`,
        description: `${ch.concept} (${ch.date})`,
        quantity: 1,
        unit_price: ch.amount,
        subtotal: ch.amount,
      });
    });
  } else if (room.extrasTotal > 0) {
    items.push({
      code: 'CONS-EXT',
      description: 'Consumos Restaurante / Minibar / Lavandería a la Habitación',
      quantity: 1,
      unit_price: room.extrasTotal,
      subtotal: room.extrasTotal,
    });
  }

  return {
    document_type: 'CUENTA_HOTEL',
    layout_variant: 'carta_membrete',
    document_number: room.checkInCode || room.id.toUpperCase(),
    issue_date: room.checkInDate || new Date().toISOString().slice(0, 10),
    customer_name: room.guestName || 'Huésped Registrado',
    customer_nit: room.guestDoc || matchedCustomer?.nit || '',
    customer_phone: matchedCustomer?.phone || '',
    extra_fields: {
      Habitación: room.roomNumber,
      Acomodación: room.roomType,
      Ubicación: room.floor,
      'Registro Check-In': room.checkInCode,
      'Fecha Ingreso': room.checkInDate,
      Noches: String(stayNights),
    },
    items,
    subtotal: grandTotal,
    grand_total: grandTotal,
    notes: 'Estado de cuenta hotelero informativo previo a facturación electrónica de Check-Out.',
  };
}

export function buildStayHistoryPrintPayload(rec: StayHistoryRecord): Record<string, unknown> {
  const stayNights = Math.max(1, rec.nights || 1);
  const items: Array<Record<string, unknown>> = [
    {
      code: rec.checkInCode || 'ALOJ',
      description: `Alojamiento ${rec.roomNumber} — ${rec.roomType}`,
      quantity: stayNights,
      unit_price: rec.nightlyRate,
      subtotal: rec.lodgingTotal,
    },
  ];

  for (let i = 0; i < (rec.charges || []).length; i++) {
    const ch = rec.charges[i];
    items.push({
      code: `EXT-${i + 1}`,
      description: `${ch.concept} (${ch.date})`,
      quantity: 1,
      unit_price: ch.amount,
      subtotal: ch.amount,
    });
  }

  if ((!rec.charges || rec.charges.length === 0) && rec.extrasTotal > 0) {
    items.push({
      code: 'EXT-HAB',
      description: 'Consumos adicionales a la habitación',
      quantity: 1,
      unit_price: rec.extrasTotal,
      subtotal: rec.extrasTotal,
    });
  }

  return {
    document_type: 'CUENTA_HOTEL',
    layout_variant: 'carta_membrete',
    document_number: `${rec.checkInCode || rec.id.toUpperCase()} · ${rec.invoiceNumber}`,
    issue_date: formatStayDateTime(rec.checkOutAt),
    customer_name: rec.guestName || 'Huésped Registrado',
    customer_nit: rec.guestDoc || '',
    extra_fields: {
      Habitación: rec.roomNumber,
      Acomodación: rec.roomType,
      Ubicación: rec.floor,
      'Folio Check-In': rec.checkInCode,
      'Fecha Ingreso': rec.checkInDate,
      'Fecha Check-Out': formatStayDateTime(rec.checkOutAt),
      Noches: String(stayNights),
      'Factura POS': rec.invoiceNumber || 'FACTURADO',
    },
    items,
    subtotal: rec.grandTotal,
    grand_total: rec.grandTotal,
    notes: `FOLIO HISTÓRICO DE ESTADÍA Y CHECK-OUT LIQUIDADO EN ${rec.invoiceNumber || 'CAJA POS'}.`,
  };
}

export interface CsvExportData {
  readonly filename: string;
  readonly headers: string[];
  readonly rows: (readonly (string | number)[])[];
}

export function buildRoomsCsvData(rooms: readonly HotelRoom[]): CsvExportData {
  return {
    filename: 'ocupacion_hotelera.csv',
    headers: [
      'ID',
      'Habitación',
      'Tipo Acomodación',
      'Piso',
      'Tarifa Noche',
      'Estado',
      'Check-In',
      'Huésped',
      'Noches',
      'Extras',
    ],
    rows: rooms.map((r) => [
      r.id,
      r.roomNumber,
      r.roomType,
      r.floor,
      r.nightlyRate,
      r.status,
      r.checkInCode,
      r.guestName,
      r.nights,
      r.extrasTotal,
    ]),
  };
}

export function buildStayHistoryCsvData(records: readonly StayHistoryRecord[]): CsvExportData {
  return {
    filename: 'historial_estadias_hoteleria.csv',
    headers: [
      'Fecha Check-Out',
      'Fecha Ingreso',
      'Folio Check-In',
      'Factura POS',
      'Habitación',
      'Acomodación',
      'Huésped',
      'Documento / NIT',
      'Noches',
      'Alojamiento COP',
      'Extras COP',
      'Total Liquidado COP',
    ],
    rows: records.map((r) => [
      formatStayDateTime(r.checkOutAt),
      r.checkInDate,
      r.checkInCode,
      r.invoiceNumber,
      r.roomNumber,
      r.roomType,
      r.guestName,
      r.guestDoc || '—',
      r.nights,
      r.lodgingTotal,
      r.extrasTotal,
      r.grandTotal,
    ]),
  };
}
