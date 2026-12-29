import type React from 'react';
import { useState } from 'react';
import type { BasculaActions } from '../../application/actions';
import type { FormOriginMode } from '../../domain/models';
import {
  validateCarrierForm,
  validateDriverForm,
  validateRouteForm,
  validateVehicleForm,
} from '../../domain/rules';

interface DirectoryFormsDeps {
  readonly actions: BasculaActions;
  readonly run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  readonly toast: (msg: string) => void;
  readonly reload: () => Promise<void>;
  readonly onVehicleCreated: (vehicleId: string, referenceTareKg: number) => void;
  readonly onDriverCreated: (driverId: string) => void;
  readonly onCarrierCreated: (carrierId: string) => void;
  readonly onRouteCreated: (routeId: string) => void;
}

export function useBasculaDirectoryForms(deps: DirectoryFormsDeps) {
  const [fleetStudioOpen, setFleetStudioOpen] = useState(false);
  const [fleetStudioEntity, setFleetStudioEntity] = useState<string>('vehicle');
  const [routeStudioOpen, setRouteStudioOpen] = useState(false);

  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [vehPlate, setVehPlate] = useState('');
  const [vehBrand, setVehBrand] = useState('');
  const [vehAxle, setVehAxle] = useState('C3S3 Tractocamión 6 Ejes');
  const [vehTare, setVehTare] = useState('16200');

  const [showDriverModal, setShowDriverModal] = useState(false);
  const [drvName, setDrvName] = useState('');
  const [drvDoc, setDrvDoc] = useState('');
  const [drvCat, setDrvCat] = useState('C3');
  const [drvPhone, setDrvPhone] = useState('');

  const [showCarrierModal, setShowCarrierModal] = useState(false);
  const [carName, setCarName] = useState('');
  const [carNit, setCarNit] = useState('');
  const [carCity, setCarCity] = useState('Bogotá D.C.');
  const [carPhone, setCarPhone] = useState('');

  const [showRouteModal, setShowRouteModal] = useState(false);
  const [routeDesc, setRouteDesc] = useState('');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');

  const submitCreateVehicle = (originMode: FormOriginMode) => (e: React.FormEvent) => {
    e.preventDefault();
    const tareNum = Number(vehTare || 0);
    const err = validateVehicleForm(vehPlate, vehBrand, tareNum);
    if (err) {
      deps.toast(err);
      return;
    }
    void deps.run(async () => {
      try {
        const vehicle = await deps.actions.createVehicle({
          plate: vehPlate,
          brand: vehBrand,
          axleConfig: vehAxle,
          referenceTareKg: tareNum,
        });
        deps.toast(`Tractocamión registrado: ${vehicle.plate} (${vehicle.code})`);
        setVehPlate('');
        setVehBrand('');
        if (originMode === 'modal') setShowVehicleModal(false);
        else setFleetStudioOpen(false);
        await deps.reload();
        deps.onVehicleCreated(vehicle.id, vehicle.referenceTareKg);
      } catch (e2) {
        deps.toast(e2 instanceof Error ? e2.message : 'Error al registrar el tractocamión');
      }
    });
  };

  const submitCreateDriver = (originMode: FormOriginMode) => (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateDriverForm(drvName, drvDoc);
    if (err) {
      deps.toast(err);
      return;
    }
    void deps.run(async () => {
      try {
        const driver = await deps.actions.createDriver({
          name: drvName,
          docNumber: drvDoc,
          licenseCategory: drvCat,
          phone: drvPhone,
        });
        deps.toast(`Conductor registrado: ${driver.name} (${driver.code})`);
        setDrvName('');
        setDrvDoc('');
        setDrvPhone('');
        if (originMode === 'modal') setShowDriverModal(false);
        else setFleetStudioOpen(false);
        await deps.reload();
        deps.onDriverCreated(driver.id);
      } catch (e2) {
        deps.toast(e2 instanceof Error ? e2.message : 'Error al registrar el conductor');
      }
    });
  };

  const submitCreateCarrier = (originMode: FormOriginMode) => (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateCarrierForm(carName, carNit);
    if (err) {
      deps.toast(err);
      return;
    }
    void deps.run(async () => {
      try {
        const carrier = await deps.actions.createCarrier({
          name: carName,
          nit: carNit,
          city: carCity,
          phone: carPhone,
        });
        deps.toast(`Transportadora registrada: ${carrier.name} (${carrier.code})`);
        setCarName('');
        setCarNit('');
        setCarPhone('');
        if (originMode === 'modal') setShowCarrierModal(false);
        else setFleetStudioOpen(false);
        await deps.reload();
        deps.onCarrierCreated(carrier.id);
      } catch (e2) {
        deps.toast(e2 instanceof Error ? e2.message : 'Error al registrar la transportadora');
      }
    });
  };

  const submitCreateRoute = (originMode: FormOriginMode) => (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateRouteForm(routeDesc);
    if (err) {
      deps.toast(err);
      return;
    }
    void deps.run(async () => {
      try {
        const route = await deps.actions.createRoute({
          description: routeDesc,
          origin,
          destination,
        });
        deps.toast(`Ruta / Carga registrada: ${route.code}`);
        setRouteDesc('');
        setOrigin('');
        setDestination('');
        if (originMode === 'modal') setShowRouteModal(false);
        else setRouteStudioOpen(false);
        await deps.reload();
        deps.onRouteCreated(route.id);
      } catch (e2) {
        deps.toast(e2 instanceof Error ? e2.message : 'Error al registrar la ruta o carga');
      }
    });
  };

  return {
    fleetStudioOpen,
    setFleetStudioOpen,
    fleetStudioEntity,
    setFleetStudioEntity,
    routeStudioOpen,
    setRouteStudioOpen,
    showVehicleModal,
    setShowVehicleModal,
    vehPlate,
    setVehPlate,
    vehBrand,
    setVehBrand,
    vehAxle,
    setVehAxle,
    vehTare,
    setVehTare,
    showDriverModal,
    setShowDriverModal,
    drvName,
    setDrvName,
    drvDoc,
    setDrvDoc,
    drvCat,
    setDrvCat,
    drvPhone,
    setDrvPhone,
    showCarrierModal,
    setShowCarrierModal,
    carName,
    setCarName,
    carNit,
    setCarNit,
    carCity,
    setCarCity,
    carPhone,
    setCarPhone,
    showRouteModal,
    setShowRouteModal,
    routeDesc,
    setRouteDesc,
    origin,
    setOrigin,
    destination,
    setDestination,
    submitCreateVehicle,
    submitCreateDriver,
    submitCreateCarrier,
    submitCreateRoute,
  };
}
