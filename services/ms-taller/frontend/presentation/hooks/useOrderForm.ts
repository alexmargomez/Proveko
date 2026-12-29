import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useToast } from '@platform/ui-sdk';
import { createWorkOrderAction } from '../../application/actions';
import {
  PREVENTIVE_PACKAGES,
  type CustomerOption,
  type OrderIntakeType,
  type Vehicle,
  type Worker,
} from '../../domain/models';
import type { TallerRepository } from '../../domain/ports';

interface UseOrderFormParams {
  repository: TallerRepository;
  vehicles: readonly Vehicle[];
  workers: readonly Worker[];
  customers: readonly CustomerOption[];
  run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  reload: () => Promise<void>;
}

export function useOrderForm({
  repository,
  vehicles,
  workers,
  customers,
  run,
  reload,
}: UseOrderFormParams) {
  const { toast } = useToast();

  const [orderStudioOpen, setOrderStudioOpen] = useState(false);
  const [orderIntakeType, setOrderIntakeType] = useState<OrderIntakeType>('preventivo');
  const [vehicleId, setVehicleId] = useState('');
  const [workerId, setWorkerId] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [ownerNameOverride, setOwnerNameOverride] = useState('');
  const [currentKm, setCurrentKm] = useState('45000');
  const [serviceDesc, setServiceDesc] = useState('');
  const [totalEstimated, setTotalEstimated] = useState('210000');

  const [correctiveSystem, setCorrectiveSystem] = useState('Sistema de Frenos y ABS');
  const [laborEstimate, setLaborEstimate] = useState('120000');
  const [partsEstimate, setPartsEstimate] = useState('160000');
  const [diagnosticScope, setDiagnosticScope] = useState('Escáner Electrónico OBD-II + Códigos DTC');
  const [reportedSymptom, setReportedSymptom] = useState('');

  useEffect(() => {
    setVehicleId((prev) => {
      if (prev && vehicles.some((v) => v.id === prev)) return prev;
      if (vehicles.length > 0) {
        const first = vehicles[0];
        setCurrentKm(String(first.currentKm || 45000));
        setOwnerNameOverride(first.customerName || '');
        setCustomerId(first.customerId || '');
        return first.id;
      }
      return '';
    });
  }, [vehicles]);

  useEffect(() => {
    setWorkerId((prev) => {
      if (prev && workers.some((w) => w.id === prev)) return prev;
      return workers.length > 0 ? workers[0].id : '';
    });
  }, [workers]);

  const handleVehicleChange = useCallback(
    (newVehId: string) => {
      setVehicleId(newVehId);
      const veh = vehicles.find((v) => v.id === newVehId);
      if (veh) {
        setCurrentKm(String(veh.currentKm || 0));
        setCustomerId(veh.customerId || '');
        setOwnerNameOverride(veh.customerName || '');
      }
    },
    [vehicles]
  );

  const handleIntakeTypeChange = useCallback(
    (key: string) => {
      const nextType = key as OrderIntakeType;
      setOrderIntakeType(nextType);
      if (nextType === 'preventivo') {
        if (!serviceDesc.trim()) {
          setServiceDesc(PREVENTIVE_PACKAGES[0].desc);
        }
        setTotalEstimated('210000');
      } else if (nextType === 'correctivo') {
        const sum = Math.max(0, Number(laborEstimate || 0)) + Math.max(0, Number(partsEstimate || 0));
        setTotalEstimated(String(sum || 280000));
      } else {
        setTotalEstimated('140000');
      }
    },
    [laborEstimate, partsEstimate, serviceDesc]
  );

  const syncCorrectiveTotals = useCallback((nextLabor: string, nextParts: string) => {
    setLaborEstimate(nextLabor);
    setPartsEstimate(nextParts);
    const sum = Math.max(0, Number(nextLabor || 0)) + Math.max(0, Number(nextParts || 0));
    setTotalEstimated(String(sum));
  }, []);

  const openOrderStudioForVehicle = useCallback((veh?: Vehicle) => {
    if (veh) {
      setVehicleId(veh.id);
      setCurrentKm(String(veh.currentKm || 0));
      setCustomerId(veh.customerId || '');
      setOwnerNameOverride(veh.customerName || '');
    }
    setOrderStudioOpen(true);
  }, []);

  const selectCreatedVehicle = useCallback((veh: Vehicle) => {
    setVehicleId(veh.id);
    setCurrentKm(String(veh.currentKm));
    setCustomerId(veh.customerId || '');
    setOwnerNameOverride(veh.customerName);
  }, []);

  const handleCreateOrder = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      void run(async () => {
        try {
          const outcome = await createWorkOrderAction(
            repository,
            {
              intakeType: orderIntakeType,
              vehicleId,
              workerId,
              customerId,
              ownerNameOverride,
              currentKm,
              serviceDesc,
              totalEstimated,
              correctiveSystem,
              diagnosticScope,
              reportedSymptom,
            },
            customers
          );
          if (!outcome.ok) {
            toast(outcome.error);
            return;
          }
          toast(`Orden de trabajo ${outcome.data.id} ingresada para placa ${outcome.data.plate}`);
          setServiceDesc('');
          setReportedSymptom('');
          setOrderStudioOpen(false);
          await reload();
        } catch (err) {
          toast(err instanceof Error ? err.message : 'No fue posible crear la orden de trabajo');
        }
      });
    },
    [
      correctiveSystem,
      currentKm,
      customerId,
      customers,
      diagnosticScope,
      orderIntakeType,
      ownerNameOverride,
      reload,
      reportedSymptom,
      repository,
      run,
      serviceDesc,
      toast,
      totalEstimated,
      vehicleId,
      workerId,
    ]
  );

  return {
    orderStudioOpen,
    setOrderStudioOpen,
    orderIntakeType,
    vehicleId,
    workerId,
    setWorkerId,
    ownerNameOverride,
    setOwnerNameOverride,
    currentKm,
    setCurrentKm,
    serviceDesc,
    setServiceDesc,
    totalEstimated,
    setTotalEstimated,
    correctiveSystem,
    setCorrectiveSystem,
    laborEstimate,
    partsEstimate,
    diagnosticScope,
    setDiagnosticScope,
    reportedSymptom,
    setReportedSymptom,
    handleVehicleChange,
    handleIntakeTypeChange,
    syncCorrectiveTotals,
    openOrderStudioForVehicle,
    selectCreatedVehicle,
    handleCreateOrder,
  };
}
