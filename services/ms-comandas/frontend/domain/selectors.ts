import {
  FLOOR_ZONE_PILLS,
  type ChannelPillKey,
  type DiningTable,
  type DraftOrderLine,
  type MenuItem,
  type OrderChannel,
  type OrderHistoryRecord,
  type WaiterRecord,
} from './models';
import { extractLocalDateKey, normalizeChannel, resolveChannel, resolveStage } from './rules';

export interface ChannelCounts {
  all: number;
  mesa: number;
  domicilio: number;
  llevar: number;
}

export interface KanbanBuckets {
  nuevas: DiningTable[];
  preparando: DiningTable[];
  listas: DiningTable[];
  entregadas: DiningTable[];
}

export function computeChannelCounts(orders: DiningTable[]): ChannelCounts {
  let mesa = 0;
  let domicilio = 0;
  let llevar = 0;
  for (const ord of orders) {
    const ch = resolveChannel(ord);
    if (ch === 'DOMICILIO') domicilio += 1;
    else if (ch === 'PARA_LLEVAR') llevar += 1;
    else mesa += 1;
  }
  return { all: orders.length, mesa, domicilio, llevar };
}

export function filterActiveOrders(
  activeOrders: DiningTable[],
  channelFilter: ChannelPillKey,
  searchQuery: string
): DiningTable[] {
  const q = searchQuery.trim().toLowerCase();
  return activeOrders.filter((ord) => {
    const ch = resolveChannel(ord);
    if (channelFilter !== 'ALL' && ch !== channelFilter) return false;
    if (!q) return true;
    const itemsText = (ord.items || [])
      .map((i) => `${i.name} ${i.note || ''}`)
      .join(' ')
      .toLowerCase();
    return (
      (ord.orderCode || '').toLowerCase().includes(q) ||
      ord.name.toLowerCase().includes(q) ||
      (ord.customerName || '').toLowerCase().includes(q) ||
      (ord.customerPhone || '').toLowerCase().includes(q) ||
      (ord.deliveryAddress || '').toLowerCase().includes(q) ||
      (ord.waiter || '').toLowerCase().includes(q) ||
      itemsText.includes(q)
    );
  });
}

export function groupKanbanBuckets(orders: DiningTable[]): KanbanBuckets {
  const nuevas: DiningTable[] = [];
  const preparando: DiningTable[] = [];
  const listas: DiningTable[] = [];
  const entregadas: DiningTable[] = [];
  for (const ord of orders) {
    const stg = resolveStage(ord);
    if (stg === 'PREPARANDO') preparando.push(ord);
    else if (stg === 'LISTA') listas.push(ord);
    else if (stg === 'ENTREGADA') entregadas.push(ord);
    else nuevas.push(ord);
  }
  return { nuevas, preparando, listas, entregadas };
}

export function buildFloorZoneList(physicalTables: DiningTable[]): string[] {
  const base: string[] = [...FLOOR_ZONE_PILLS];
  for (const t of physicalTables) {
    if (t.zone && !base.includes(t.zone)) base.push(t.zone);
  }
  return base;
}

export function filterFloorTables(
  physicalTables: DiningTable[],
  floorZonePill: string,
  searchQuery: string
): DiningTable[] {
  const q = searchQuery.trim().toLowerCase();
  return physicalTables.filter((t) => {
    if (floorZonePill !== 'Todas las Zonas' && t.zone !== floorZonePill) return false;
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.zone.toLowerCase().includes(q) ||
      (t.waiter || '').toLowerCase().includes(q) ||
      (t.customerName || '').toLowerCase().includes(q) ||
      (t.orderCode || '').toLowerCase().includes(q)
    );
  });
}

export function buildWaiterSelectOptions(
  waiters: WaiterRecord[],
  extraNames: string[]
): Array<{ value: string; label: string }> {
  const activeList = waiters.filter((w) => w.active);
  const seen = new Set(activeList.map((w) => w.fullName.trim().toLowerCase()));
  const out = activeList.map((w) => ({
    value: w.fullName,
    label: `${w.fullName} — ${w.zone}`,
  }));
  for (const extra of extraNames) {
    const clean = extra.trim();
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      out.push({ value: clean, label: clean });
    }
  }
  if (out.length === 0) out.push({ value: 'Mesero Turno', label: 'Mesero Turno' });
  return out;
}

export function extractMenuCategories(menuItems: MenuItem[]): string[] {
  const cats = new Set<string>();
  for (const m of menuItems) {
    if (m.category) cats.add(m.category);
  }
  return ['TODAS', ...Array.from(cats)];
}

export function filterStudioMenuItems(
  menuItems: MenuItem[],
  category: string,
  searchQuery: string
): MenuItem[] {
  const q = searchQuery.trim().toLowerCase();
  return menuItems.filter((m) => {
    if (category !== 'TODAS' && m.category !== category) return false;
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      m.code.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q)
    );
  });
}

export function upsertDraftOrderLine(
  prev: DraftOrderLine[],
  dish: MenuItem,
  cleanNote: string
): DraftOrderLine[] {
  const existingIdx = prev.findIndex(
    (l) => l.productId === dish.id && l.note.trim() === cleanNote
  );
  if (existingIdx >= 0) {
    const copy = [...prev];
    copy[existingIdx] = { ...copy[existingIdx], qty: copy[existingIdx].qty + 1 };
    return copy;
  }
  return [
    ...prev,
    {
      draftId: `${dish.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      productId: dish.id,
      code: dish.code,
      name: dish.name,
      price: dish.salePrice,
      qty: 1,
      note: cleanNote,
    },
  ];
}

export function filterOrderHistory(
  history: OrderHistoryRecord[],
  channelPill: 'ALL' | OrderChannel,
  dateFrom: string,
  dateTo: string,
  search: string
): OrderHistoryRecord[] {
  const q = search.trim().toLowerCase();
  return history.filter((rec) => {
    const ch = normalizeChannel(rec.channel);
    if (channelPill !== 'ALL' && ch !== channelPill) return false;
    const closedDate = extractLocalDateKey(rec.closedAt);
    if (dateFrom && closedDate && closedDate < dateFrom) return false;
    if (dateTo && closedDate && closedDate > dateTo) return false;
    if (!q) return true;
    const itemsMatch = (rec.items || []).some(
      (it) => it.name.toLowerCase().includes(q) || (it.note || '').toLowerCase().includes(q)
    );
    return (
      (rec.orderCode || '').toLowerCase().includes(q) ||
      (rec.invoiceNumber || '').toLowerCase().includes(q) ||
      (rec.tableName || '').toLowerCase().includes(q) ||
      (rec.customerName || '').toLowerCase().includes(q) ||
      (rec.waiter || '').toLowerCase().includes(q) ||
      (rec.zone || '').toLowerCase().includes(q) ||
      itemsMatch
    );
  });
}

export function computeHistoryChannelCounts(history: OrderHistoryRecord[]): ChannelCounts {
  let mesa = 0;
  let domicilio = 0;
  let llevar = 0;
  for (const r of history) {
    const ch = normalizeChannel(r.channel);
    if (ch === 'DOMICILIO') domicilio += 1;
    else if (ch === 'PARA_LLEVAR') llevar += 1;
    else mesa += 1;
  }
  return { all: history.length, mesa, domicilio, llevar };
}
