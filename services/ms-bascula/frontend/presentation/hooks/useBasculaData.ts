import type React from 'react';
import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  useLicensing,
  useNavigation,
  useToast,
  useAsyncAction,
  downloadCsvUtf8,
} from '@platform/ui-sdk';
import type { BasculaActions } from '../../application/actions';
import {
  VALID_MODULES,
  type BasculaModuleKey,
  type CargoRoute,
  type Carrier,
  type Driver,
  type HeavyVehicle,
  type ScaleTicket,
} from '../../domain/models';
import {
  buildRouteStatsMap,
  buildVehicleIndex,
  classifyAxleGroup,
  computeNetKg,
  getDefaultAxlePreset,
  getMaxLegalGrossKg,
  getSuggestedGrossForAxle,
  validateScaleTicketWeights,
} from '../../domain/rules';

export function useBasculaData(actions: BasculaActions) {
  const { activeModuleKey } = useNavigation();
  const { hasModule, hasFeature } = useLicensing();
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();

  const [weighStudioOpen, setWeighStudioOpen] = useState(false);
  const [studioAxleType, setStudioAxleType] = useState<string>('c3s_tractomula');
  const [humidityPct, setHumidityPct] = useState('0.8');
  const [monitoredTicketId, setMonitoredTicketId] = useState<string>('');

  const [nextTicketCode, setNextTicketCode] = useState('BAS-1006');
  const [nextVehicleCode, setNextVehicleCode] = useState('CAM-303');
  const [nextDriverCode, setNextDriverCode] = useState('COND-203');
  const [nextCarrierCode, setNextCarrierCode] = useState('TRN-403');
  const [nextRouteCode, setNextRouteCode] = useState('CAR-106');

  const [tickets, setTickets] = useState<ScaleTicket[]>([]);
  const [vehicles, setVehicles] = useState<HeavyVehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [carriers, setCarriers] = useState<Carrier[]>([]);
  const [routes, setRoutes] = useState<CargoRoute[]>([]);

  const [vehicleId, setVehicleId] = useState('');
  const [driverId, setDriverId] = useState('');
  const [carrierId, setCarrierId] = useState('');
  const [cargoId, setCargoId] = useState('');
  const [grossKg, setGrossKg] = useState('48500');
  const [tareKg, setTareKg] = useState('16200');

  const reload = useCallback(async () => {
    try {
      const data = await actions.loadSnapshot();
      const vList = data.vehicles;
      const dList = data.drivers;
      const cList = data.carriers;
      const rList = data.routes;
      const tList = data.tickets;

      setNextTicketCode(data.nextTicketCode);
      setNextVehicleCode(data.nextVehicleCode);
      setNextDriverCode(data.nextDriverCode);
      setNextCarrierCode(data.nextCarrierCode);
      setNextRouteCode(data.nextRouteCode);

      setTickets(tList);
      setVehicles(vList);
      setDrivers(dList);
      setCarriers(cList);
      setRoutes(rList);

      if (tList.length > 0) {
        setMonitoredTicketId((prev) => (prev && tList.some((t) => t.id === prev) ? prev : tList[0].id));
      }

      setVehicleId((prev) => {
        if (prev && vList.some((v) => v.id === prev)) return prev;
        if (vList.length > 0) {
          setTareKg(String(vList[0].referenceTareKg || 16200));
          setStudioAxleType(classifyAxleGroup(vList[0].axleConfig));
          return vList[0].id;
        }
        return '';
      });
      setDriverId((prev) => (prev && dList.some((d) => d.id === prev) ? prev : dList[0]?.id || ''));
      setCarrierId((prev) => (prev && cList.some((c) => c.id === prev) ? prev : cList[0]?.id || ''));
      setCargoId((prev) => (prev && rList.some((r) => r.id === prev) ? prev : rList[0]?.id || ''));
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No fue posible cargar la estación de báscula');
    }
  }, [actions, toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const currentTab: BasculaModuleKey =
    (VALID_MODULES as readonly string[]).includes(activeModuleKey) && hasModule(activeModuleKey)
      ? (activeModuleKey as BasculaModuleKey)
      : VALID_MODULES.find((m) => hasModule(m)) || 'pesaje_camionero';

  const vehicleMap = useMemo(() => buildVehicleIndex(vehicles), [vehicles]);

  const grossNumeric = Number(grossKg || 0);
  const tareNumeric = Number(tareKg || 0);
  const liveNetKg = computeNetKg(grossNumeric, tareNumeric);
  const liveNetTons = (liveNetKg / 1000).toFixed(2);
  const maxLegalGrossKg = getMaxLegalGrossKg(studioAxleType);
  const grossCapacityPct = maxLegalGrossKg > 0 ? (grossNumeric / maxLegalGrossKg) * 100 : 0;

  const totalNetDispatchedKg = useMemo(
    () => tickets.reduce((acc, t) => acc + (t.netKg || 0), 0),
    [tickets]
  );
  const totalTons = (totalNetDispatchedKg / 1000).toFixed(2);
  const dualSignatureEnabled = hasFeature('pesaje_camionero', 'tiquete_doble_firma');

  const activeLedTicket = useMemo(() => {
    if (tickets.length === 0) return null;
    return tickets.find((t) => t.id === monitoredTicketId) || tickets[0];
  }, [tickets, monitoredTicketId]);

  const ledGross = activeLedTicket ? activeLedTicket.grossKg : grossNumeric;
  const ledTare = activeLedTicket ? activeLedTicket.tareKg : tareNumeric;
  const ledNet = activeLedTicket ? activeLedTicket.netKg : liveNetKg;

  const handleSelectStudioAxle = (axleKey: string, onFallbackAxleConfig?: (config: string) => void) => {
    setStudioAxleType(axleKey);
    const matching = vehicles.find((v) => classifyAxleGroup(v.axleConfig) === axleKey);
    if (matching) {
      setVehicleId(matching.id);
      if (matching.referenceTareKg > 0) {
        setTareKg(String(matching.referenceTareKg));
      }
      setGrossKg(getSuggestedGrossForAxle(axleKey));
    } else {
      const preset = getDefaultAxlePreset(axleKey);
      onFallbackAxleConfig?.(preset.axleConfig);
      setTareKg(preset.tareKg);
      setGrossKg(preset.grossKg);
    }
  };

  const handleSelectVehicle = (id: string) => {
    setVehicleId(id);
    const found = vehicles.find((v) => v.id === id);
    if (found) {
      setStudioAxleType(classifyAxleGroup(found.axleConfig));
      if (found.referenceTareKg > 0) {
        setTareKg(String(found.referenceTareKg));
      }
    }
  };

  const handleEmitScaleTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateScaleTicketWeights(grossNumeric, tareNumeric);
    if (validationErr) {
      toast(validationErr);
      return;
    }
    void run(async () => {
      try {
        const ticket = await actions.emitTicket({
          vehicleId,
          driverId,
          carrierId,
          cargoId,
          grossKg: grossNumeric,
          tareKg: tareNumeric,
        });
        toast(
          `Tiquete ${ticket.id} emitido (${ticket.netKg.toLocaleString('es-CO')} kg netos destarados)`
        );
        setMonitoredTicketId(ticket.id);
        await reload();
        setWeighStudioOpen(false);
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible emitir el tiquete de báscula');
      }
    });
  };

  const handleExportTicketsCsv = () => {
    downloadCsvUtf8(
      'tiquetes_bascula.csv',
      ['Tiquete', 'Fecha', 'Placa', 'Conductor', 'Transportadora', 'Carga / Ruta', 'Bruto kg', 'Tara kg', 'Neto kg'],
      tickets.map((t) => [
        t.id,
        t.date,
        t.plate,
        t.driverName,
        t.carrierName,
        t.cargoDesc,
        t.grossKg,
        t.tareKg,
        t.netKg,
      ])
    );
  };

  const handleExportRoutesCsv = () => {
    const routeStats = buildRouteStatsMap(tickets);
    downloadCsvUtf8(
      'rutas_cargas_bascula.csv',
      ['Código', 'Descripción Carga', 'Origen', 'Destino', 'Viajes', 'Peso Neto Total kg'],
      routes.map((r) => {
        const stat = routeStats.get(r.id);
        return [r.code, r.description, r.origin, r.destination, stat?.tripsCount || 0, stat?.totalNetKg || 0];
      })
    );
  };

  return {
    busy,
    run,
    toast,
    reload,
    currentTab,
    dualSignatureEnabled,
    nextTicketCode,
    nextVehicleCode,
    nextDriverCode,
    nextCarrierCode,
    nextRouteCode,
    tickets,
    vehicles,
    drivers,
    carriers,
    routes,
    vehicleMap,
    weighStudioOpen,
    setWeighStudioOpen,
    studioAxleType,
    humidityPct,
    setHumidityPct,
    monitoredTicketId,
    setMonitoredTicketId,
    activeLedTicket,
    ledGross,
    ledTare,
    ledNet,
    vehicleId,
    setVehicleId,
    driverId,
    setDriverId,
    carrierId,
    setCarrierId,
    cargoId,
    setCargoId,
    grossKg,
    setGrossKg,
    tareKg,
    setTareKg,
    grossNumeric,
    tareNumeric,
    liveNetKg,
    liveNetTons,
    maxLegalGrossKg,
    grossCapacityPct,
    totalNetDispatchedKg,
    totalTons,
    handleSelectStudioAxle,
    handleSelectVehicle,
    handleEmitScaleTicket,
    handleExportTicketsCsv,
    handleExportRoutesCsv,
  };
}
