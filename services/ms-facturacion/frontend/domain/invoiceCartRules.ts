import type { InvoiceItemRecord, ProductOption } from './models';

export interface InvoiceTypeOptionSpec {
  key: string;
  icon: string;
  title: string;
  description: string;
  badge?: string;
}

export function buildInvoiceTypeOptions(flags: {
  hasComandas: boolean;
  hasTallerModule: boolean;
  canCredit: boolean;
}): InvoiceTypeOptionSpec[] {
  const opts: InvoiceTypeOptionSpec[] = [
    {
      key: 'MOSTRADOR',
      icon: '🛒',
      title: 'Factura Estándar / Mostrador',
      description: 'Liquidación directa de productos y servicios comerciales.',
    },
  ];
  if (flags.hasComandas) {
    opts.push({
      key: 'COMANDA',
      icon: '🍽️',
      title: 'Liquidación de Comanda / Orden',
      description: 'Selecciona la orden o mesa activa y carga sus servicios automáticamente.',
      badge: 'Comandas',
    });
  }
  if (flags.hasTallerModule) {
    opts.push({
      key: 'TALLER',
      icon: '🔧',
      title: 'Factura Automotriz / Taller',
      description: 'Placa, kilometraje, orden de trabajo OT y comisión técnico.',
      badge: 'Automotriz',
    });
  }
  if (flags.canCredit) {
    opts.push({
      key: 'CORPORATIVA_CXC',
      icon: '🏢',
      title: 'Factura Corporativa / Crédito CxC',
      description: 'Orden de compra, fecha de vencimiento y cartera CxC.',
      badge: 'Crédito CxC',
    });
  }
  return opts;
}

export function appendProductToCart(
  cart: InvoiceItemRecord[],
  product: ProductOption,
  customQty?: number
): InvoiceItemRecord[] {
  const qtyToAdd = Math.max(1, Math.round(customQty || 1));
  const idx = cart.findIndex(
    (it) => it.itemType === 'PRODUCTO' && it.productId === product.id
  );
  if (idx >= 0) {
    const copy = [...cart];
    const nextQty = copy[idx].quantity + qtyToAdd;
    copy[idx] = {
      ...copy[idx],
      quantity: nextQty,
      subtotal: Math.round(nextQty * copy[idx].unitPrice),
    };
    return copy;
  }
  return [
    ...cart,
    {
      productId: product.id,
      code: product.code,
      description: product.name,
      itemType: 'PRODUCTO',
      quantity: qtyToAdd,
      unitPrice: product.salePrice,
      taxPct: product.taxPct,
      subtotal: Math.round(qtyToAdd * product.salePrice),
    },
  ];
}

export function patchCartItemAt(
  cart: InvoiceItemRecord[],
  index: number,
  patch: Partial<InvoiceItemRecord>
): InvoiceItemRecord[] {
  const next = [...cart];
  const updated = { ...next[index], ...patch };
  if (updated.quantity <= 0) {
    next.splice(index, 1);
  } else {
    updated.subtotal = Math.round(updated.quantity * updated.unitPrice);
    next[index] = updated;
  }
  return next;
}
