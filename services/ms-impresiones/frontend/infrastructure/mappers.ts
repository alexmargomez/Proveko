import type {
  BrandingConfig,
  PreparedPrintDocument,
  PrintDocumentLine,
  RenderedPrintDocument,
} from '../domain/models';
import { DEFAULT_BRANDING, normalizeDefaultFormat, sanitizePreviewColor } from '../domain/rules';

export interface BrandingDto {
  readonly companyName?: string;
  readonly nit?: string;
  readonly taxRegime?: string;
  readonly address?: string;
  readonly phone?: string;
  readonly email?: string;
  readonly dianResolution?: string;
  readonly footerWarranty?: string;
  readonly primaryColor?: string;
  readonly defaultFormat?: string;
}

export interface BrandingResponseDto {
  readonly ok?: boolean;
  readonly branding?: BrandingDto;
}

export interface PrintLineDto {
  readonly code?: string;
  readonly description?: string;
  readonly quantity?: number;
  readonly unit_price?: number;
  readonly tax_pct?: number;
  readonly subtotal?: number;
}

export interface PreparedDocDto {
  readonly DocumentType?: string;
  readonly DocumentNumber?: string;
  readonly IssueDate?: string;
  readonly CustomerName?: string;
  readonly CustomerNit?: string;
  readonly CustomerPhone?: string;
  readonly CustomerAddress?: string;
  readonly PaymentMethod?: string;
  readonly ExtraFields?: Record<string, string>;
  readonly Items?: readonly PrintLineDto[];
  readonly Subtotal?: number;
  readonly DiscountTotal?: number;
  readonly TaxTotal?: number;
  readonly GrandTotal?: number;
  readonly PendingBalance?: number;
  readonly Notes?: string;
}

export interface RenderJsonResponseDto {
  readonly title?: string;
  readonly format?: string;
  readonly branding?: BrandingDto;
  readonly document?: PreparedDocDto;
}

export function mapBrandingDto(dto: BrandingDto | null | undefined): BrandingConfig {
  return {
    ...DEFAULT_BRANDING,
    companyName: dto?.companyName ?? DEFAULT_BRANDING.companyName,
    nit: dto?.nit ?? DEFAULT_BRANDING.nit,
    taxRegime: dto?.taxRegime ?? DEFAULT_BRANDING.taxRegime,
    address: dto?.address ?? DEFAULT_BRANDING.address,
    phone: dto?.phone ?? DEFAULT_BRANDING.phone,
    email: dto?.email ?? DEFAULT_BRANDING.email,
    dianResolution: dto?.dianResolution ?? DEFAULT_BRANDING.dianResolution,
    footerWarranty: dto?.footerWarranty ?? DEFAULT_BRANDING.footerWarranty,
    primaryColor: sanitizePreviewColor(dto?.primaryColor),
    defaultFormat: normalizeDefaultFormat(dto?.defaultFormat),
  };
}

export function mapBrandingResponseDto(res: BrandingResponseDto | null | undefined): BrandingConfig | null {
  if (!res?.branding) return null;
  return mapBrandingDto(res.branding);
}

function mapPrintLineDto(dto: PrintLineDto): PrintDocumentLine {
  return {
    code: dto.code ?? '',
    description: dto.description ?? '',
    quantity: Number(dto.quantity ?? 0),
    unitPrice: Number(dto.unit_price ?? 0),
    taxPct: Number(dto.tax_pct ?? 0),
    subtotal: Number(dto.subtotal ?? 0),
  };
}

function mapPreparedDocDto(dto: PreparedDocDto | null | undefined): PreparedPrintDocument {
  return {
    documentType: dto?.DocumentType ?? '',
    documentNumber: dto?.DocumentNumber ?? '',
    issueDate: dto?.IssueDate ?? '',
    customerName: dto?.CustomerName ?? '',
    customerNit: dto?.CustomerNit ?? '',
    customerPhone: dto?.CustomerPhone ?? '',
    customerAddress: dto?.CustomerAddress ?? '',
    paymentMethod: dto?.PaymentMethod ?? '',
    extraFields: dto?.ExtraFields ?? {},
    items: (dto?.Items ?? []).map(mapPrintLineDto),
    subtotal: Number(dto?.Subtotal ?? 0),
    discountTotal: Number(dto?.DiscountTotal ?? 0),
    taxTotal: Number(dto?.TaxTotal ?? 0),
    grandTotal: Number(dto?.GrandTotal ?? 0),
    pendingBalance: Number(dto?.PendingBalance ?? 0),
    notes: dto?.Notes ?? '',
  };
}

export function mapRenderResponseDto(dto: RenderJsonResponseDto): RenderedPrintDocument {
  return {
    title: dto.title ?? 'Documento',
    format: dto.format ?? 'carta_membrete',
    branding: mapBrandingDto(dto.branding),
    document: mapPreparedDocDto(dto.document),
  };
}
