import type { ScaleTicket } from './models';

export function buildTicketPrintPayload(
  tk: ScaleTicket,
  dualSignatureEnabled: boolean
): Record<string, unknown> {
  const extraFields: Record<string, string> = {
    'Placa Tractocamión': tk.plate,
    Conductor: tk.driverName,
    Transportadora: tk.carrierName,
    'Carga / Ruta': tk.cargoDesc,
    'Peso Bruto': `${tk.grossKg.toLocaleString('es-CO')} kg`,
    'Peso Tara': `${tk.tareKg.toLocaleString('es-CO')} kg`,
    'Peso Neto Destarado': `${tk.netKg.toLocaleString('es-CO')} kg`,
  };

  if (dualSignatureEnabled) {
    extraFields['Firma Conductor'] = `______________________ (${tk.driverName})`;
    extraFields['Firma Operador Báscula'] = '______________________ (Operador Certificado)';
  }

  return {
    document_type: 'TIQUETE_BASCULA',
    layout_variant: 'carta_membrete',
    document_number: tk.id,
    issue_date: tk.date,
    customer_name: tk.carrierName,
    extra_fields: extraFields,
    items: [
      {
        code: tk.id,
        description: `Pesaje Camionero Certificado — ${tk.cargoDesc} [Bruto: ${tk.grossKg.toLocaleString(
          'es-CO'
        )} kg | Tara: ${tk.tareKg.toLocaleString('es-CO')} kg | Neto: ${tk.netKg.toLocaleString('es-CO')} kg]`,
        quantity: tk.netKg,
        unit_price: 0,
        subtotal: 0,
      },
    ],
    subtotal: 0,
    grand_total: 0,
    notes: dualSignatureEnabled
      ? 'TIQUETE OFICIAL CON DOBLE FIRMA DE CONFORMIDAD: Conductor del vehículo y Operador de Báscula.'
      : 'Tiquete oficial de pesaje camionero certificado.',
  };
}
