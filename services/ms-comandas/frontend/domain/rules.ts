import type {
  CreateOrderInput,
  DiningTable,
  InventoryLookupProduct,
  MenuItem,
  MenuItemFormDraft,
  MenuItemPayloadInput,
  OrderChannel,
  OrderProcessStep,
  OrderStage,
  OrderStudioDraft,
  TableFormDraft,
  TablePayloadInput,
  ValidationResult,
  WaiterFormDraft,
  WaiterPayloadInput,
} from './models';

export function normalizeChannel(raw?: string): OrderChannel {
  const clean = (raw || '').toUpperCase().trim();
  if (clean === 'DOMICILIO') return 'DOMICILIO';
  if (clean === 'PARA_LLEVAR') return 'PARA_LLEVAR';
  return 'MESA';
}

export function resolveChannel(tbl: DiningTable): OrderChannel {
  return normalizeChannel(tbl.channel);
}

export function resolveStage(tbl: DiningTable): OrderStage {
  const raw = (tbl.orderStage || '').toUpperCase().trim();
  if (tbl.status === 'Libre' && (!tbl.items || tbl.items.length === 0)) {
    return 'LIBRE';
  }
  if (raw === 'NUEVA' || raw === 'PREPARANDO' || raw === 'LISTA' || raw === 'ENTREGADA') {
    return raw;
  }
  if (tbl.status === 'En Cocina') return 'PREPARANDO';
  if (tbl.status !== 'Libre' || (tbl.items && tbl.items.length > 0)) return 'NUEVA';
  return 'LIBRE';
}

export function formatOpenedElapsed(openedAt?: string): string {
  const clean = (openedAt || '').trim();
  if (!clean) return 'En curso';
  if (clean.toLowerCase().startsWith('hace ')) return clean;
  const parsed = Date.parse(clean);
  if (Number.isNaN(parsed)) return clean;
  const diffMin = Math.max(1, Math.round((Date.now() - parsed) / 60000));
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const hrs = Math.floor(diffMin / 60);
  const rem = diffMin % 60;
  return rem > 0 ? `Hace ${hrs}h ${rem}m` : `Hace ${hrs}h`;
}

export function channelBadgeFor(channel: OrderChannel): {
  label: string;
  tone: 'coral' | 'blue' | 'purple';
} {
  if (channel === 'DOMICILIO') return { label: 'Domicilio', tone: 'coral' };
  if (channel === 'PARA_LLEVAR') return { label: 'Para llevar', tone: 'purple' };
  return { label: 'Mesa', tone: 'blue' };
}

export function buildOrderProcessSteps(
  stage: OrderStage,
  onSelectStage?: (target: OrderStage) => void
): OrderProcessStep[] {
  const order: Array<Exclude<OrderStage, 'LIBRE'>> = ['NUEVA', 'PREPARANDO', 'LISTA', 'ENTREGADA'];
  const labels: Record<Exclude<OrderStage, 'LIBRE'>, string> = {
    NUEVA: 'Nueva',
    PREPARANDO: 'Cocina',
    LISTA: 'Lista',
    ENTREGADA: 'Entregada',
  };
  const currentIdx = stage === 'LIBRE' ? -1 : order.indexOf(stage);

  return order.map((st, idx) => {
    let status: OrderProcessStep['status'] = 'pending';
    if (currentIdx > idx) status = 'done';
    else if (currentIdx === idx) status = st === 'ENTREGADA' ? 'done' : 'active';

    return {
      step: idx + 1,
      label: labels[st],
      status,
      tooltip: `Etapa: ${labels[st]}`,
      onClick: onSelectStage && stage !== 'LIBRE' ? () => onSelectStage(st) : undefined,
    };
  });
}

export function formatHistoryDateTime(iso?: string): string {
  const clean = (iso || '').trim();
  if (!clean) return '—';
  const parsed = new Date(clean);
  if (Number.isNaN(parsed.getTime())) return clean;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${pad(
    parsed.getHours()
  )}:${pad(parsed.getMinutes())}`;
}

export function extractLocalDateKey(iso?: string): string {
  const clean = (iso || '').trim();
  if (!clean) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
    const parsed = new Date(clean);
    if (!Number.isNaN(parsed.getTime())) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
    }
    return clean.slice(0, 10);
  }
  return '';
}

export function mergeMenuWithInventoryLookups(
  localProducts: MenuItem[],
  lookupProducts: InventoryLookupProduct[]
): MenuItem[] {
  const combined: MenuItem[] = localProducts.map((m) => ({
    ...m,
    fromInventory: false,
  }));
  const seenCodes = new Set(combined.map((m) => m.code.toUpperCase()));
  const seenIds = new Set(combined.map((m) => m.id));

  for (const p of lookupProducts) {
    if (!p || p.salePrice <= 0) continue;
    const upperCode = (p.code || '').toUpperCase();
    if (seenIds.has(p.id) || (upperCode && seenCodes.has(upperCode))) continue;
    seenIds.add(p.id);
    if (upperCode) seenCodes.add(upperCode);
    combined.push({
      id: p.id,
      code: p.code || 'CAT',
      name: p.name,
      category: p.category || 'Catálogo Inventario',
      salePrice: p.salePrice,
      taxPct: p.taxPct ?? 8,
      fromInventory: true,
    });
  }
  return combined;
}

export function validateOrderStudioDraft(
  draft: OrderStudioDraft,
  notesEnabled: boolean
): ValidationResult<CreateOrderInput> {
  if (draft.draftLines.length === 0) {
    return { ok: false, error: 'Agrega al menos un plato o servicio al pedido antes de confirmar' };
  }
  if (draft.channel === 'MESA' && !draft.tableId) {
    return { ok: false, error: 'Selecciona o crea una mesa destino para la comanda' };
  }
  if (draft.channel === 'DOMICILIO') {
    if (!draft.customerName.trim()) {
      return { ok: false, error: 'Ingresa el nombre del cliente para el domicilio' };
    }
    if (!draft.deliveryAddress.trim()) {
      return { ok: false, error: 'Ingresa la dirección exacta de entrega' };
    }
  }
  if (draft.channel === 'PARA_LLEVAR' && !draft.customerName.trim()) {
    return { ok: false, error: 'Ingresa el nombre de quien retira el pedido' };
  }

  const composedPaymentHint =
    draft.channel === 'DOMICILIO' && draft.cashChangeFor.trim()
      ? `${draft.paymentMethod} — cambio de $${draft.cashChangeFor.trim()}`
      : draft.paymentMethod;

  const effectiveAddress =
    draft.channel === 'DOMICILIO'
      ? draft.deliveryAddress.trim()
      : draft.channel === 'PARA_LLEVAR'
      ? draft.pickupWindow
      : '';

  return {
    ok: true,
    input: {
      channel: draft.channel,
      tableId: draft.channel === 'MESA' ? draft.tableId : '',
      waiter: draft.waiter.trim(),
      customerName: draft.customerName.trim(),
      customerPhone: draft.customerPhone.trim(),
      deliveryAddress: effectiveAddress,
      guests: draft.channel === 'MESA' ? Math.max(1, Number(draft.guests || 1)) : 0,
      paymentHint: composedPaymentHint,
      items: draft.draftLines.map((l) => ({
        productId: l.productId,
        name: l.name,
        price: l.price,
        qty: l.qty,
        note: notesEnabled ? l.note.trim() : '',
      })),
    },
  };
}

export function validateTableDraft(draft: TableFormDraft): ValidationResult<TablePayloadInput> {
  if (!draft.name.trim()) {
    return { ok: false, error: 'Ingresa el nombre o número de la mesa' };
  }
  return {
    ok: true,
    input: {
      name: draft.name.trim(),
      zone: draft.zone,
      waiter: draft.waiter.trim(),
      guests: Math.max(1, Number(draft.capacity || 4)),
    },
  };
}

export function validateMenuItemDraft(
  draft: MenuItemFormDraft
): ValidationResult<MenuItemPayloadInput> {
  const numericPrice = Number(draft.price);
  if (!draft.name.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
    return { ok: false, error: 'Ingresa nombre y un precio unitario mayor a cero' };
  }
  return {
    ok: true,
    input: {
      name: draft.name.trim(),
      category: draft.category,
      salePrice: numericPrice,
      taxPct: Number(draft.taxPct || 8),
    },
  };
}

export function validateWaiterDraft(draft: WaiterFormDraft): ValidationResult<WaiterPayloadInput> {
  if (!draft.fullName.trim()) {
    return { ok: false, error: 'Ingresa el nombre completo del mesero' };
  }
  return {
    ok: true,
    input: {
      fullName: draft.fullName.trim(),
      docId: draft.docId.trim(),
      phone: draft.phone.trim(),
      zone: draft.zone,
      shift: draft.shift,
      active: draft.active === 'true',
    },
  };
}

export function buildPosHandoffPayload(
  tbl: DiningTable,
  menuItems: MenuItem[]
): Record<string, unknown> {
  const menuById = new Map(menuItems.map((p) => [p.id, p]));
  return {
    linkedTableId: tbl.id,
    tableName: tbl.orderCode ? `${tbl.name} (${tbl.orderCode})` : tbl.name,
    customerName: tbl.customerName || '',
    items: tbl.items.map((it) => {
      const prod = menuById.get(it.productId);
      const isMenuDish = !it.productId || it.productId.toLowerCase().startsWith('mnu-');
      return {
        kind: isMenuDish ? 'SERVICIO' : 'PRODUCTO',
        refId: isMenuDish ? '' : it.productId,
        code: prod?.code || 'GASTRO',
        name: it.note ? `${it.name} (${it.note})` : it.name,
        qty: it.qty,
        price: it.price,
        taxPct: prod?.taxPct ?? 8,
      };
    }),
  };
}
