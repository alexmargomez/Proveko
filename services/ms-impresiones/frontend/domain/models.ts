export type PrintFormatVariant = 'carta_membrete' | 'media_carta' | 'tirilla_80mm';

export type CanvasPreviewVariant = PrintFormatVariant | 'factura_taller';

export interface BrandingConfig {
  readonly companyName: string;
  readonly nit: string;
  readonly taxRegime: string;
  readonly address: string;
  readonly phone: string;
  readonly email: string;
  readonly dianResolution: string;
  readonly footerWarranty: string;
  readonly primaryColor: string;
  readonly defaultFormat: PrintFormatVariant;
}

export interface PrintFormatOption {
  readonly value: PrintFormatVariant;
  readonly label: string;
  readonly sublabel: string;
}

export interface StudioVariantCard {
  readonly key: CanvasPreviewVariant;
  readonly icon: string;
  readonly title: string;
  readonly description: string;
  readonly badge: string;
}

export interface SampleLineItem {
  readonly code: string;
  readonly description: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly taxPct: number;
  readonly subtotal: number;
}

export interface PrintDocumentLine {
  readonly code: string;
  readonly description: string;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly taxPct: number;
  readonly subtotal: number;
}

export interface PreparedPrintDocument {
  readonly documentType: string;
  readonly documentNumber: string;
  readonly issueDate: string;
  readonly customerName: string;
  readonly customerNit: string;
  readonly customerPhone: string;
  readonly customerAddress: string;
  readonly paymentMethod: string;
  readonly extraFields: Record<string, string>;
  readonly items: readonly PrintDocumentLine[];
  readonly subtotal: number;
  readonly discountTotal: number;
  readonly taxTotal: number;
  readonly grandTotal: number;
  readonly pendingBalance: number;
  readonly notes: string;
}

export interface RenderedPrintDocument {
  readonly title: string;
  readonly format: string;
  readonly branding: BrandingConfig;
  readonly document: PreparedPrintDocument;
}

export interface PreviewDisplayData {
  readonly safeColor: string;
  readonly displayCompany: string;
  readonly displayNit: string;
  readonly displayRegime: string;
  readonly displayAddress: string;
  readonly displayPhone: string;
  readonly displayEmail: string;
  readonly displayResolution: string;
  readonly displayWarranty: string;
  readonly canvasBadgeLabel: string;
}

export interface ModalFormatOption {
  readonly key: string;
  readonly label: string;
}
