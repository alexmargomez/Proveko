import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  useLicensing,
  useNavigation,
  useToast,
  useAsyncAction,
  downloadCsvUtf8,
} from '@platform/ui-sdk';
import type { HoteleriaActions } from '../../application/actions';
import {
  buildCheckoutPosPayload,
  buildRoomsCsvData,
  buildStayHistoryCsvData,
} from '../../domain/documents';
import type { GuestOption, HotelRoom, StayHistoryRecord } from '../../domain/models';
import {
  filterRooms,
  filterStayHistory,
  partitionRooms,
  resolveActiveHotelTab,
} from '../../domain/rules';
import { useHoteleriaForms } from './useHoteleriaForms';

export function useHoteleriaWorkspace(actions: HoteleriaActions) {
  const { hasService, hasModule } = useLicensing();
  const { activeModuleKey, setActiveModuleKey, navigateTo } = useNavigation();
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();

  const [receptionDisplayMode, setReceptionDisplayMode] = useState<'board' | 'table'>('board');
  const [ratesDisplayMode, setRatesDisplayMode] = useState<'board' | 'table'>('board');

  const [statusPillFilter, setStatusPillFilter] = useState('ALL');
  const [floorPillFilter, setFloorPillFilter] = useState('ALL');
  const [roomSearch, setRoomSearch] = useState('');

  const [nextCheckInCode, setNextCheckInCode] = useState('CHK-406');
  const [rooms, setRooms] = useState<HotelRoom[]>([]);
  const [stayHistory, setStayHistory] = useState<StayHistoryRecord[]>([]);
  const [customers, setCustomers] = useState<GuestOption[]>([]);

  const [historyDateFrom, setHistoryDateFrom] = useState('');
  const [historyDateTo, setHistoryDateTo] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [selectedStayRecord, setSelectedStayRecord] = useState<StayHistoryRecord | null>(null);

  const partition = useMemo(() => partitionRooms(rooms), [rooms]);
  const hasCustomerDirectory = hasService('ms-clientes') && customers.length > 0;

  const syncSelectionsRef = useRef<(avail: readonly HotelRoom[], cList: readonly GuestOption[]) => void>(
    () => undefined
  );

  const reload = useCallback(async () => {
    try {
      const includeCustomers = hasService('ms-clientes');
      const { snapshot, lookups } = await actions.loadWorkspace(includeCustomers);
      setNextCheckInCode(snapshot.nextCheckInCode);
      setRooms(snapshot.rooms);
      setStayHistory(snapshot.stayHistory);
      setCustomers(lookups.customers);
      const avail = snapshot.rooms.filter((rm) => rm.status === 'Disponible');
      syncSelectionsRef.current(avail, lookups.customers);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No fue posible cargar el estado hotelero');
    }
  }, [actions, hasService, toast]);

  const forms = useHoteleriaForms({
    actions,
    availableRooms: partition.availableRooms,
    customers,
    hasCustomerDirectory,
    run,
    toast,
    reload,
  });

  syncSelectionsRef.current = forms.syncSelections;

  useEffect(() => {
    void reload();
  }, [reload]);

  const currentTab = resolveActiveHotelTab(activeModuleKey, hasModule);

  const filteredRooms = useMemo(
    () => filterRooms(rooms, statusPillFilter, floorPillFilter, roomSearch),
    [rooms, statusPillFilter, floorPillFilter, roomSearch]
  );

  const filteredStayHistory = useMemo(
    () => filterStayHistory(stayHistory, historyDateFrom, historyDateTo, historySearch),
    [stayHistory, historyDateFrom, historyDateTo, historySearch]
  );

  const handleCheckoutToPos = (room: HotelRoom) => {
    if (!hasService('ms-facturacion')) {
      toast('El servicio de Facturación POS no está activo en la suscripción actual');
      return;
    }
    navigateTo('ms-facturacion', 'pos_mostrador', buildCheckoutPosPayload(room));
    toast(`Cuenta de ${room.roomNumber} enviada a Caja POS para Check-Out`);
  };

  const openInvoiceInPos = (invoiceNumber: string) => {
    navigateTo('ms-facturacion', 'pos_mostrador', { search: invoiceNumber });
  };

  const handleExportStayHistoryCsv = () => {
    const csv = buildStayHistoryCsvData(filteredStayHistory);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  };

  const handleExportRoomsCsv = () => {
    const csv = buildRoomsCsvData(rooms);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  };

  return {
    busy,
    hasModule,
    hasService,
    setActiveModuleKey,
    currentTab,
    receptionDisplayMode,
    setReceptionDisplayMode,
    ratesDisplayMode,
    setRatesDisplayMode,
    statusPillFilter,
    setStatusPillFilter,
    floorPillFilter,
    setFloorPillFilter,
    roomSearch,
    setRoomSearch,
    nextCheckInCode,
    rooms,
    stayHistory,
    customers,
    hasCustomerDirectory,
    historyDateFrom,
    setHistoryDateFrom,
    historyDateTo,
    setHistoryDateTo,
    historySearch,
    setHistorySearch,
    selectedStayRecord,
    setSelectedStayRecord,
    availableRooms: partition.availableRooms,
    occupiedRooms: partition.occupiedRooms,
    maintenanceRooms: partition.maintenanceRooms,
    activeHotelTotal: partition.activeHotelTotal,
    occupancyPct: partition.occupancyPct,
    distinctFloors: partition.distinctFloors,
    filteredRooms,
    filteredStayHistory,
    reload,
    handleCheckoutToPos,
    openInvoiceInPos,
    handleExportStayHistoryCsv,
    handleExportRoomsCsv,
    forms,
  };
}
