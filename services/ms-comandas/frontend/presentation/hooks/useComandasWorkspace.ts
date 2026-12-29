import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  downloadCsvUtf8,
  useAsyncAction,
  useLicensing,
  useNavigation,
  useToast,
} from '@platform/ui-sdk';
import {
  advanceOrderStageAction,
  deleteMenuItemAction,
  deleteTableAction,
  deleteWaiterAction,
  loadComandasWorkspace,
  removeOrderItemAction,
} from '../../application/actions';
import { buildLiveOrdersCsv } from '../../domain/documents';
import {
  STAGE_LABELS,
  VALID_MODULES,
  type AccountsSubTab,
  type ChannelPillKey,
  type ComandasModuleKey,
  type DiningTable,
  type MenuItem,
  type OrderHistoryRecord,
  type OrderItem,
  type OrderStage,
  type SalonDisplayMode,
  type WaiterRecord,
} from '../../domain/models';
import type { ComandasRepository } from '../../domain/ports';
import { buildPosHandoffPayload, resolveChannel, resolveStage } from '../../domain/rules';
import {
  buildFloorZoneList,
  computeChannelCounts,
  filterActiveOrders,
  filterFloorTables,
  groupKanbanBuckets,
} from '../../domain/selectors';

export function useComandasWorkspace(repository: ComandasRepository) {
  const { hasService, hasModule, hasFeature } = useLicensing();
  const { activeModuleKey, navigateTo } = useNavigation();
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();

  const [salonView, setSalonView] = useState<SalonDisplayMode>('floor');
  const [accountsSubTab, setAccountsSubTab] = useState<AccountsSubTab>('live');
  const [channelFilter, setChannelFilter] = useState<ChannelPillKey>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [floorZonePill, setFloorZonePill] = useState<string>('Todas las Zonas');

  const [nextMenuCode, setNextMenuCode] = useState('MNU-209');
  const [nextWaiterCode, setNextWaiterCode] = useState('MSR-305');
  const [tables, setTables] = useState<DiningTable[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [waiters, setWaiters] = useState<WaiterRecord[]>([]);
  const [orderHistory, setOrderHistory] = useState<OrderHistoryRecord[]>([]);

  const [detailModalTableId, setDetailModalTableId] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<{ table: DiningTable; item: OrderItem } | null>(
    null
  );
  const [tableToDelete, setTableToDelete] = useState<DiningTable | null>(null);
  const [dishToDelete, setDishToDelete] = useState<MenuItem | null>(null);
  const [waiterToDelete, setWaiterToDelete] = useState<WaiterRecord | null>(null);

  const reload = useCallback(async () => {
    try {
      const data = await loadComandasWorkspace(repository, hasService('ms-inventario'));
      setNextMenuCode(data.nextMenuCode);
      setNextWaiterCode(data.nextWaiterCode);
      setTables(data.tables);
      setMenuItems(data.menuItems);
      setWaiters(data.waiters);
      setOrderHistory(data.orderHistory);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No fue posible cargar las comandas en vivo');
    }
  }, [repository, hasService, toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const currentModule: ComandasModuleKey =
    (VALID_MODULES as readonly string[]).includes(activeModuleKey) && hasModule(activeModuleKey)
      ? (activeModuleKey as ComandasModuleKey)
      : VALID_MODULES.find((m) => hasModule(m)) || 'mapa_mesas';

  const canManageOrders =
    hasModule('mapa_mesas') ||
    hasModule('catalogo_mesas') ||
    hasModule('carta_servicios') ||
    hasModule('directorio_meseros');
  const notesEnabled = hasFeature('mapa_mesas', 'notas_preparacion');

  const physicalTables = useMemo(
    () => tables.filter((t) => resolveChannel(t) === 'MESA'),
    [tables]
  );
  const activeOrders = useMemo(
    () => tables.filter((t) => resolveStage(t) !== 'LIBRE' && (t.items || []).length > 0),
    [tables]
  );
  const nonTableOrders = useMemo(
    () => activeOrders.filter((t) => resolveChannel(t) !== 'MESA'),
    [activeOrders]
  );
  const detailModalTable = useMemo(
    () => (detailModalTableId ? tables.find((t) => t.id === detailModalTableId) || null : null),
    [tables, detailModalTableId]
  );

  const countsByChannel = useMemo(() => computeChannelCounts(activeOrders), [activeOrders]);
  const filteredActiveOrders = useMemo(
    () => filterActiveOrders(activeOrders, channelFilter, searchQuery),
    [activeOrders, channelFilter, searchQuery]
  );
  const kanbanBuckets = useMemo(
    () => groupKanbanBuckets(filteredActiveOrders),
    [filteredActiveOrders]
  );
  const floorZoneList = useMemo(() => buildFloorZoneList(physicalTables), [physicalTables]);
  const filteredFloorTables = useMemo(
    () => filterFloorTables(physicalTables, floorZonePill, searchQuery),
    [physicalTables, floorZonePill, searchQuery]
  );
  const totalLiveBilling = useMemo(
    () => activeOrders.reduce((acc, t) => acc + (t.total || 0), 0),
    [activeOrders]
  );

  const handleStageChange = useCallback(
    (tbl: DiningTable, nextStage: OrderStage) => {
      void run(async () => {
        try {
          await advanceOrderStageAction(repository, tbl.id, nextStage);
          toast(`${tbl.orderCode || tbl.name}: ${STAGE_LABELS[nextStage]}`);
          await reload();
        } catch (err) {
          toast(err instanceof Error ? err.message : 'No fue posible actualizar la etapa');
        }
      });
    },
    [reload, repository, run, toast]
  );

  const confirmDeleteTable = useCallback(() => {
    if (!tableToDelete) return;
    const target = tableToDelete;
    void run(async () => {
      try {
        await deleteTableAction(repository, target.id);
        toast(`Mesa eliminada: ${target.name}`);
        setTableToDelete(null);
        if (detailModalTableId === target.id) setDetailModalTableId(null);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible eliminar la mesa');
      }
    });
  }, [detailModalTableId, reload, repository, run, tableToDelete, toast]);

  const confirmDeleteDish = useCallback(() => {
    if (!dishToDelete) return;
    const target = dishToDelete;
    void run(async () => {
      try {
        await deleteMenuItemAction(repository, target.id);
        toast(`Ítem eliminado de la carta: ${target.name}`);
        setDishToDelete(null);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible eliminar el ítem de la carta');
      }
    });
  }, [dishToDelete, reload, repository, run, toast]);

  const confirmDeleteWaiter = useCallback(() => {
    if (!waiterToDelete) return;
    const target = waiterToDelete;
    void run(async () => {
      try {
        await deleteWaiterAction(repository, target.id);
        toast(`Mesero eliminado: ${target.fullName}`);
        setWaiterToDelete(null);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible eliminar el mesero');
      }
    });
  }, [reload, repository, run, toast, waiterToDelete]);

  const confirmRemoveItem = useCallback(() => {
    if (!itemToDelete) return;
    const { table, item } = itemToDelete;
    void run(async () => {
      try {
        await removeOrderItemAction(repository, table.id, item.itemId);
        toast(`Línea retirada de ${table.name}`);
        setItemToDelete(null);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible retirar el plato');
      }
    });
  }, [itemToDelete, reload, repository, run, toast]);

  const handlePassToPos = useCallback(
    (tbl: DiningTable) => {
      if (!tbl.items || tbl.items.length === 0) {
        toast('La comanda no registra consumos activos para facturar');
        return;
      }
      if (!hasService('ms-facturacion')) {
        toast('El servicio de Facturación POS no está activo en la suscripción actual');
        return;
      }
      setDetailModalTableId(null);
      navigateTo('ms-facturacion', 'pos_mostrador', buildPosHandoffPayload(tbl, menuItems));
      toast(`Cuenta ${tbl.orderCode || tbl.name} transferida a Caja POS`);
    },
    [hasService, menuItems, navigateTo, toast]
  );

  const handleExportLiveCsv = useCallback(() => {
    const csv = buildLiveOrdersCsv(tables);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  }, [tables]);

  const openInvoiceInPos = hasService('ms-facturacion')
    ? (invoiceNumber: string) =>
        navigateTo('ms-facturacion', 'pos_mostrador', { search: invoiceNumber })
    : undefined;

  return {
    busy,
    run,
    reload,
    currentModule,
    canManageOrders,
    notesEnabled,
    salonView,
    setSalonView,
    accountsSubTab,
    setAccountsSubTab,
    channelFilter,
    setChannelFilter,
    searchQuery,
    setSearchQuery,
    floorZonePill,
    setFloorZonePill,
    nextMenuCode,
    nextWaiterCode,
    tables,
    menuItems,
    waiters,
    orderHistory,
    physicalTables,
    activeOrders,
    nonTableOrders,
    detailModalTable,
    setDetailModalTableId,
    countsByChannel,
    filteredActiveOrders,
    kanbanBuckets,
    floorZoneList,
    filteredFloorTables,
    totalLiveBilling,
    itemToDelete,
    setItemToDelete,
    tableToDelete,
    setTableToDelete,
    dishToDelete,
    setDishToDelete,
    waiterToDelete,
    setWaiterToDelete,
    handleStageChange,
    confirmDeleteTable,
    confirmDeleteDish,
    confirmDeleteWaiter,
    confirmRemoveItem,
    handlePassToPos,
    handleExportLiveCsv,
    openInvoiceInPos,
  };
}
