import type {
  BrandingConfig,
  CanvasPreviewVariant,
  ModalFormatOption,
  PreviewDisplayData,
  PrintFormatOption,
  PrintFormatVariant,
  SampleLineItem,
  StudioVariantCard,
} from './models';

export const DEFAULT_PRIMARY_COLOR = '#023047';

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export const DEFAULT_BRANDING: BrandingConfig = {
  companyName: '',
  nit: '',
  taxRegime: 'Responsable de IVA — Régimen Ordinario',
  address: '',
  phone: '',
  email: '',
  dianResolution: '',
  footerWarranty: '',
  primaryColor: DEFAULT_PRIMARY_COLOR,
  defaultFormat: 'carta_membrete',
};

export const PRINT_FORMAT_OPTIONS: PrintFormatOption[] = [
  {
    value: 'carta_membrete',
    label: 'Carta con Membrete Corporativo (PDF / Láser)',
    sublabel: 'Hoja completa institucional',
  },
  {
    value: 'media_carta',
    label: 'Media Carta Comercial (Horizontal / Compacto)',
    sublabel: 'Ahorro de papel comercial',
  },
  {
    value: 'tirilla_80mm',
    label: 'Tirilla Térmica POS 80mm (Mostrador)',
    sublabel: 'Impresoras térmicas de caja',
  },
];

export const STUDIO_VARIANT_CARDS: StudioVariantCard[] = [
  {
    key: 'carta_membrete',
    icon: '📄',
    title: 'Carta Membrete Corporativa',
    description: 'Hoja institucional completa con franja de marca, tabla detallada, CUFE y firmas.',
    badge: 'PDF · Carta',
  },
  {
    key: 'media_carta',
    icon: '📑',
    title: 'Media Carta Comercial',
    description: 'Formato compacto horizontal optimizado para entregas ágiles de mostrador y despacho.',
    badge: 'Compacto',
  },
  {
    key: 'tirilla_80mm',
    icon: '🧾',
    title: 'Tirilla Térmica POS 80mm',
    description: 'Rollo continuo de 320px con bordes dentados, tipografía térmica y código QR fiscal.',
    badge: '80mm POS',
  },
  {
    key: 'factura_taller',
    icon: '🔧',
    title: 'Orden / Factura Automotriz',
    description: 'Plantilla especializada con bloque técnico de placa, línea vehicular, km y técnico.',
    badge: 'Automotriz',
  },
];

export const CURATED_BRAND_SWATCHES: readonly string[] = [
  '#023047',
  '#0f172a',
  '#1d4ed8',
  '#047857',
  '#6d28d9',
  '#b45309',
  '#be123c',
];

export const SAMPLE_ITEMS: readonly SampleLineItem[] = [
  {
    code: 'PRD-1011',
    description: 'Suministro Corporativo Certificado',
    quantity: 2,
    unitPrice: 148000,
    taxPct: 19,
    subtotal: 296000,
  },
  {
    code: 'SRV-010',
    description: 'Servicio Técnico Especializado',
    quantity: 1,
    unitPrice: 140000,
    taxPct: 0,
    subtotal: 140000,
  },
];

export const SAMPLE_TOTALS = {
  subtotal: 436000,
  taxTotal: 56240,
  grandTotal: 492240,
} as const;

export function sanitizePreviewColor(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  return HEX_COLOR_PATTERN.test(trimmed) ? trimmed : DEFAULT_PRIMARY_COLOR;
}

export function isPrintFormatVariant(value: string): value is PrintFormatVariant {
  return value === 'tirilla_80mm' || value === 'media_carta' || value === 'carta_membrete';
}

export function normalizeDefaultFormat(raw: string | undefined): PrintFormatVariant {
  if (raw && isPrintFormatVariant(raw)) {
    return raw;
  }
  return 'carta_membrete';
}

export function normalizeCanvasVariant(raw: string | undefined): CanvasPreviewVariant {
  if (raw === 'factura_taller') return 'factura_taller';
  return normalizeDefaultFormat(raw);
}

export function resolveCanvasBadgeLabel(variant: CanvasPreviewVariant): string {
  if (variant === 'tirilla_80mm') return 'Tirilla POS 80mm (320px)';
  if (variant === 'media_carta') return 'Media Carta Comercial';
  if (variant === 'factura_taller') return 'Orden / Factura Automotriz';
  return 'Carta Membrete Corporativa';
}

export function resolvePreviewDisplayData(
  form: BrandingConfig,
  canvasVariant: CanvasPreviewVariant
): PreviewDisplayData {
  return {
    safeColor: sanitizePreviewColor(form.primaryColor),
    displayCompany: form.companyName.trim() || 'INVERSIONES Y SOLUCIONES EMPRESARIALES S.A.S.',
    displayNit: form.nit.trim() || '901.482.190-4',
    displayRegime: form.taxRegime.trim() || 'Responsable de IVA — Régimen Ordinario',
    displayAddress: form.address.trim() || 'Av. El Dorado # 68C-61 Torre Central — Bogotá D.C.',
    displayPhone: form.phone.trim() || '601 742 8890',
    displayEmail: form.email.trim() || 'facturacion@empresa.co',
    displayResolution:
      form.dianResolution.trim() ||
      'Autorización Numeración Facturación Electrónica DIAN N° 18764062194012 · Vigencia 12 meses · Prefijo FEVP del 1 al 50.000',
    displayWarranty:
      form.footerWarranty.trim() ||
      'Esta factura electrónica de venta se asimila en todos sus efectos legales a una letra de cambio según el Código de Comercio. Garantía sujeta a términos técnicos.',
    canvasBadgeLabel: resolveCanvasBadgeLabel(canvasVariant),
  };
}

export function buildSamplePrintPayload(variant: string): Record<string, unknown> {
  return {
    document_type: 'FACTURA ELECTRÓNICA DE VENTA (MUESTRA)',
    layout_variant: variant,
    document_number: 'FEVP-9012',
    customer_name: 'Comercializadora Andina S.A.S.',
    customer_nit: '901.452.100-2',
    customer_phone: '310 450 9988',
    customer_address: 'Cra. 15 # 93-40 Of. 301 — Bogotá D.C.',
    payment_method: 'Transferencia Bancaria',
    extra_fields:
      variant === 'factura_taller'
        ? {
            Placa: 'KLM-452',
            Vehículo: 'Toyota Hilux 2.8 Diesel 4x4',
            Kilometraje: '64.200 km',
            'Próximo Aceite': '69.200 km',
            Técnico: 'Jorge Iván Ríos',
            'Orden de Servicio': 'OT-3041',
          }
        : {
            PuntoVenta: 'Caja Principal',
            Ciudad: 'Bogotá D.C.',
          },
    items: SAMPLE_ITEMS.map((item) => ({
      code: item.code,
      description: item.description,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      tax_pct: item.taxPct,
      subtotal: item.subtotal,
    })),
    subtotal: SAMPLE_TOTALS.subtotal,
    discount_total: 0,
    tax_total: SAMPLE_TOTALS.taxTotal,
    grand_total: SAMPLE_TOTALS.grandTotal,
    pending_balance: 0,
    notes: 'Documento de prueba renderizado con el membrete institucional activo.',
  };
}

export function extractInitialVariant(payload: Record<string, unknown>): string {
  const raw = String(payload.layout_variant || payload.layoutVariant || payload.format || 'carta_membrete')
    .trim()
    .toLowerCase();
  return raw || 'carta_membrete';
}

export function buildModalFormatOptions(initialVariant: string): readonly ModalFormatOption[] {
  return [
    ...(initialVariant === 'factura_taller' ? [{ key: 'factura_taller', label: 'Formato Taller' }] : []),
    { key: 'carta_membrete', label: 'Carta / A4' },
    { key: 'media_carta', label: 'Media Carta' },
    { key: 'tirilla_80mm', label: 'Tirilla 80mm' },
  ];
}

export function buildPrintPageCss(activeFormat: string): string {
  const isThermal = activeFormat === 'tirilla_80mm';
  const pageSize = isThermal ? '80mm auto' : activeFormat === 'media_carta' ? 'letter landscape' : 'letter portrait';
  const pageMargin = isThermal ? '4mm' : '12mm';
  const tableFontSize = isThermal ? '11px' : '12.5px';
  return `
      @page { size: ${pageSize}; margin: ${pageMargin}; }
      body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; padding: 12px; }
      table { width: 100%; border-collapse: collapse; font-size: ${tableFontSize}; }
      th, td { padding: 6px; border-bottom: 1px solid #cbd5e1; text-align: left; }
      .num { text-align: right; white-space: nowrap; }
    `;
}
