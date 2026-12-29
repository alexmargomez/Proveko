import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useToast } from '@platform/ui-sdk';
import { deleteVehicleAction, registerVehicleAction } from '../../application/actions';
import type { CustomerOption, Vehicle } from '../../domain/models';
import type { TallerRepository } from '../../domain/ports';

interface UseVehicleFormParams {
  repository: TallerRepository;
  customers: readonly CustomerOption[];
  run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  reload: () => Promise<void>;
  onVehicleCreated: (vehicle: Vehicle) => void;
}

export function useVehicleForm({
  repository,
  customers,
  run,
  reload,
  onVehicleCreated,
}: UseVehicleFormParams) {
  const { toast } = useToast();

  const [showNewVehicleModal, setShowNewVehicleModal] = useState(false);
  const [vehicleStudioOpen, setVehicleStudioOpen] = useState(false);
  const [vehPlate, setVehPlate] = useState('');
  const [vehBrand, setVehBrand] = useState('');
  const [vehType, setVehType] = useState('Automóvil');
  const [vehCustomerName, setVehCustomerName] = useState('');
  const [vehCustomerId, setVehCustomerId] = useState('');
  const [vehKm, setVehKm] = useState('40000');
  const [vehSoat, setVehSoat] = useState('2027-06-30');
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);

  useEffect(() => {
    setVehCustomerId((prev) =>
      prev && customers.some((c) => c.id === prev) ? prev : customers[0]?.id || ''
    );
  }, [customers]);

  const submitCreateVehicle = useCallback(
    (origin: 'modal' | 'studio') => (e: FormEvent) => {
      e.preventDefault();
      void run(async () => {
        try {
          const outcome = await registerVehicleAction(
            repository,
            {
              plate: vehPlate,
              brand: vehBrand,
              vehicleType: vehType,
              customerName: vehCustomerName,
              customerId: vehCustomerId,
              currentKm: vehKm,
              soatExpiry: vehSoat,
            },
            customers
          );
          if (!outcome.ok) {
            toast(outcome.error);
            return;
          }
          toast(`Vehículo registrado con placa ${outcome.data.plate}`);
          setVehPlate('');
          setVehBrand('');
          setVehCustomerName('');
          if (origin === 'modal') {
            setShowNewVehicleModal(false);
          } else {
            setVehicleStudioOpen(false);
          }
          await reload();
          onVehicleCreated(outcome.data);
        } catch (err) {
          toast(err instanceof Error ? err.message : 'Error al registrar el vehículo');
        }
      });
    },
    [
      customers,
      onVehicleCreated,
      reload,
      repository,
      run,
      toast,
      vehBrand,
      vehCustomerId,
      vehCustomerName,
      vehKm,
      vehPlate,
      vehSoat,
      vehType,
    ]
  );

  const confirmDeleteVehicle = useCallback(() => {
    if (!vehicleToDelete) return;
    const target = vehicleToDelete;
    void run(async () => {
      try {
        await deleteVehicleAction(repository, target.id);
        toast(`Vehículo ${target.plate} eliminado del directorio`);
        setVehicleToDelete(null);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible eliminar el vehículo');
      }
    });
  }, [reload, repository, run, toast, vehicleToDelete]);

  return {
    showNewVehicleModal,
    setShowNewVehicleModal,
    vehicleStudioOpen,
    setVehicleStudioOpen,
    vehPlate,
    setVehPlate,
    vehBrand,
    setVehBrand,
    vehType,
    setVehType,
    vehCustomerName,
    setVehCustomerName,
    vehCustomerId,
    setVehCustomerId,
    vehKm,
    setVehKm,
    vehSoat,
    setVehSoat,
    vehicleToDelete,
    setVehicleToDelete,
    submitCreateVehicle,
    confirmDeleteVehicle,
  };
}
