import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '@platform/ui-sdk';
import { submitStudioOrderAction } from '../../application/actions';
import {
  PICKUP_WINDOW_OPTIONS,
  type ChannelPillKey,
  type DiningTable,
  type DraftOrderLine,
  type MenuItem,
  type OrderChannel,
  type OrderStudioDraft,
  type WaiterRecord,
} from '../../domain/models';
import type { ComandasRepository } from '../../domain/ports';
import { resolveStage } from '../../domain/rules';
import {
  extractMenuCategories,
  filterStudioMenuItems,
  upsertDraftOrderLine,
} from '../../domain/selectors';

interface UseOrderStudioOptions {
  repository: ComandasRepository;
  run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  reload: () => Promise<void>;
  physicalTables: DiningTable[];
  menuItems: MenuItem[];
  waiters: WaiterRecord[];
  channelFilter: ChannelPillKey;
  notesEnabled: boolean;
  onBeforeOpen: () => void;
}

const INITIAL_STUDIO_DRAFT: OrderStudioDraft = {
  channel: 'MESA',
  tableId: '',
  guests: '4',
  waiter: '',
  customerName: '',
  customerPhone: '',
  deliveryAddress: '',
  cashChangeFor: '',
  pickupWindow: PICKUP_WINDOW_OPTIONS[0].value,
  paymentMethod: 'Tarjeta crédito / débito',
  draftLines: [],
};

export function useOrderStudio({
  repository,
  run,
  reload,
  physicalTables,
  menuItems,
  waiters,
  channelFilter,
  notesEnabled,
  onBeforeOpen,
}: UseOrderStudioOptions) {
  const { toast } = useToast();

  const [studioOpen, setStudioOpen] = useState(false);
  const [draft, setDraft] = useState<OrderStudioDraft>(INITIAL_STUDIO_DRAFT);
  const [menuCategory, setMenuCategory] = useState('TODAS');
  const [menuSearch, setMenuSearch] = useState('');
  const [quickNote, setQuickNote] = useState('');

  const patchDraft = useCallback((patch: Partial<OrderStudioDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  useEffect(() => {
    setDraft((prev) => {
      if (prev.tableId && physicalTables.some((t) => t.id === prev.tableId)) return prev;
      const nextId = physicalTables.length > 0 ? physicalTables[0].id : '';
      return nextId === prev.tableId ? prev : { ...prev, tableId: nextId };
    });
  }, [physicalTables]);

  const menuCategories = useMemo(() => extractMenuCategories(menuItems), [menuItems]);
  const filteredStudioMenu = useMemo(
    () => filterStudioMenuItems(menuItems, menuCategory, menuSearch),
    [menuItems, menuCategory, menuSearch]
  );
  const selectedStudioTable = useMemo(
    () => physicalTables.find((t) => t.id === draft.tableId) || null,
    [physicalTables, draft.tableId]
  );
  const draftSubtotal = useMemo(
    () => draft.draftLines.reduce((acc, l) => acc + l.qty * l.price, 0),
    [draft.draftLines]
  );
  const existingTableTotal =
    draft.channel === 'MESA' && selectedStudioTable ? selectedStudioTable.total || 0 : 0;
  const studioProjectedTotal = existingTableTotal + draftSubtotal;

  const openOrderStudio = useCallback(
    (preset?: { channel?: OrderChannel; table?: DiningTable }) => {
      const targetChannel: OrderChannel =
        preset?.channel ||
        (channelFilter === 'DOMICILIO'
          ? 'DOMICILIO'
          : channelFilter === 'PARA_LLEVAR'
          ? 'PARA_LLEVAR'
          : 'MESA');

      onBeforeOpen();
      const fallbackWaiter = waiters.find((w) => w.active)?.fullName || 'Mesero Turno';

      if (preset?.table) {
        setDraft({
          ...INITIAL_STUDIO_DRAFT,
          channel: targetChannel,
          tableId: preset.table.id,
          waiter: preset.table.waiter || fallbackWaiter,
          guests: String(preset.table.guests && preset.table.guests > 0 ? preset.table.guests : 4),
          customerName: preset.table.customerName || '',
          paymentMethod: preset.table.paymentHint || 'Tarjeta crédito / débito',
        });
      } else {
        const defaultTable =
          physicalTables.find((t) => resolveStage(t) === 'LIBRE') || physicalTables[0] || null;
        setDraft({
          ...INITIAL_STUDIO_DRAFT,
          channel: targetChannel,
          tableId: defaultTable?.id || '',
          waiter: defaultTable?.waiter || fallbackWaiter,
          guests: String(
            defaultTable?.guests && defaultTable.guests > 0 ? defaultTable.guests : 4
          ),
          paymentMethod:
            targetChannel === 'DOMICILIO' ? 'Efectivo contraentrega' : 'Tarjeta crédito / débito',
        });
      }
      setQuickNote('');
      setMenuCategory('TODAS');
      setMenuSearch('');
      setStudioOpen(true);
    },
    [channelFilter, onBeforeOpen, physicalTables, waiters]
  );

  const handleSelectStudioTable = useCallback(
    (newTableId: string) => {
      const found = physicalTables.find((t) => t.id === newTableId);
      setDraft((prev) => ({
        ...prev,
        tableId: newTableId,
        waiter: found ? found.waiter || '' : prev.waiter,
        guests: found && found.guests && found.guests > 0 ? String(found.guests) : prev.guests,
        customerName: found && found.customerName ? found.customerName : prev.customerName,
      }));
    },
    [physicalTables]
  );

  const handleChannelChange = useCallback((nextChannel: OrderChannel) => {
    setDraft((prev) => ({
      ...prev,
      channel: nextChannel,
      paymentMethod:
        nextChannel === 'DOMICILIO' ? 'Efectivo contraentrega' : 'Tarjeta crédito / débito',
    }));
  }, []);

  const addDishToDraft = useCallback(
    (dish: MenuItem) => {
      const cleanNote = notesEnabled ? quickNote.trim() : '';
      setDraft((prev) => ({
        ...prev,
        draftLines: upsertDraftOrderLine(prev.draftLines, dish, cleanNote),
      }));
      if (cleanNote) setQuickNote('');
    },
    [notesEnabled, quickNote]
  );

  const updateDraftLines = useCallback(
    (updater: (lines: DraftOrderLine[]) => DraftOrderLine[]) => {
      setDraft((prev) => ({ ...prev, draftLines: updater(prev.draftLines) }));
    },
    []
  );

  const updateDraftQty = useCallback(
    (draftId: string, delta: number) =>
      updateDraftLines((lines) =>
        lines
          .map((l) => (l.draftId === draftId ? { ...l, qty: l.qty + delta } : l))
          .filter((l) => l.qty > 0)
      ),
    [updateDraftLines]
  );

  const updateDraftNote = useCallback(
    (draftId: string, nextNote: string) =>
      updateDraftLines((lines) =>
        lines.map((l) => (l.draftId === draftId ? { ...l, note: nextNote } : l))
      ),
    [updateDraftLines]
  );

  const removeDraftLine = useCallback(
    (draftId: string) => updateDraftLines((lines) => lines.filter((l) => l.draftId !== draftId)),
    [updateDraftLines]
  );

  const handleSubmitStudioOrder = useCallback(() => {
    void run(async () => {
      try {
        const res = await submitStudioOrderAction(repository, draft, notesEnabled);
        if (!res.ok) {
          toast(res.error);
          return;
        }
        toast(`Comanda ${res.data.orderCode || res.data.name} registrada y enviada`);
        setStudioOpen(false);
        setDraft((prev) => ({ ...prev, draftLines: [] }));
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible registrar la comanda');
      }
    });
  }, [draft, notesEnabled, reload, repository, run, toast]);

  return {
    studioOpen,
    setStudioOpen,
    draft,
    patchDraft,
    handleChannelChange,
    handleSelectStudioTable,
    menuCategory,
    setMenuCategory,
    menuSearch,
    setMenuSearch,
    quickNote,
    setQuickNote,
    menuCategories,
    filteredStudioMenu,
    selectedStudioTable,
    draftSubtotal,
    existingTableTotal,
    studioProjectedTotal,
    openOrderStudio,
    addDishToDraft,
    updateDraftQty,
    updateDraftNote,
    removeDraftLine,
    handleSubmitStudioOrder,
  };
}
