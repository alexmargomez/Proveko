import {
  DEFAULT_CUSTOMER_NAME,
  DEFAULT_PAYMENT_METHOD,
  type Ticket,
} from './models';

export function buildTicketPrintPayload(tkt: Ticket): Record<string, unknown> {
  return {
    document_type: 'BOLETA / TIQUETE DE ACCESO',
    layout_variant: 'tirilla_80mm',
    document_number: tkt.code,
    issue_date: tkt.createdAt,
    customer_name: tkt.customerName || DEFAULT_CUSTOMER_NAME,
    customer_nit: tkt.customerNit || '',
    payment_method: tkt.paymentMethod || DEFAULT_PAYMENT_METHOD,
    extra_fields: {
      Evento: tkt.eventName,
      Localidad: tkt.zone,
      'Entradas Autorizadas': String(tkt.qty),
    },
    items: [
      {
        code: tkt.code,
        description: `${tkt.eventName} — Localidad: ${tkt.zone}`,
        quantity: tkt.qty,
        unit_price: tkt.unitPrice,
        subtotal: tkt.total,
      },
    ],
    subtotal: tkt.total,
    grand_total: tkt.total,
    notes: 'Tiquete válido únicamente para la función y localidad indicadas. Conserve su colilla.',
  };
}

export function buildTicketsCsvData(tickets: readonly Ticket[]): {
  readonly filename: string;
  readonly headers: string[];
  readonly rows: (readonly (string | number)[])[];
} {
  return {
    filename: 'taquilla_boletas.csv',
    headers: [
      'Boleta',
      'Fecha',
      'Evento',
      'Localidad',
      'Comprador',
      'Documento',
      'Cantidad',
      'Precio Unitario',
      'Total',
      'Medio Pago',
    ],
    rows: tickets.map((t) => [
      t.code,
      t.createdAt,
      t.eventName,
      t.zone,
      t.customerName,
      t.customerNit,
      t.qty,
      t.unitPrice,
      t.total,
      t.paymentMethod,
    ]),
  };
}
