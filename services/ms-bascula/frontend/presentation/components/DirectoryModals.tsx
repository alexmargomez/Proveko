import React from 'react';
import { PkFullscreenDialog, PkModal } from '@platform/ui-sdk';
import { CarrierForm, DriverForm, RouteForm, VehicleForm } from './DirectoryForms';

export interface DirectoryModalsProps {
  readonly busy: boolean;
  readonly routeStudioOpen: boolean;
  readonly onCloseRouteStudio: () => void;
  readonly showVehicleModal: boolean;
  readonly onCloseVehicleModal: () => void;
  readonly showDriverModal: boolean;
  readonly onCloseDriverModal: () => void;
  readonly showCarrierModal: boolean;
  readonly onCloseCarrierModal: () => void;
  readonly showRouteModal: boolean;
  readonly onCloseRouteModal: () => void;
  readonly nextVehicleCode: string;
  readonly vehPlate: string;
  readonly onVehPlateChange: (v: string) => void;
  readonly vehBrand: string;
  readonly onVehBrandChange: (v: string) => void;
  readonly vehAxle: string;
  readonly onVehAxleChange: (v: string) => void;
  readonly vehTare: string;
  readonly onVehTareChange: (v: string) => void;
  readonly onSubmitVehicleModal: (e: React.FormEvent) => void;
  readonly nextDriverCode: string;
  readonly drvName: string;
  readonly onDrvNameChange: (v: string) => void;
  readonly drvDoc: string;
  readonly onDrvDocChange: (v: string) => void;
  readonly drvCat: string;
  readonly onDrvCatChange: (v: string) => void;
  readonly drvPhone: string;
  readonly onDrvPhoneChange: (v: string) => void;
  readonly onSubmitDriverModal: (e: React.FormEvent) => void;
  readonly nextCarrierCode: string;
  readonly carName: string;
  readonly onCarNameChange: (v: string) => void;
  readonly carNit: string;
  readonly onCarNitChange: (v: string) => void;
  readonly carCity: string;
  readonly onCarCityChange: (v: string) => void;
  readonly carPhone: string;
  readonly onCarPhoneChange: (v: string) => void;
  readonly onSubmitCarrierModal: (e: React.FormEvent) => void;
  readonly nextRouteCode: string;
  readonly routeDesc: string;
  readonly onRouteDescChange: (v: string) => void;
  readonly origin: string;
  readonly onOriginChange: (v: string) => void;
  readonly destination: string;
  readonly onDestinationChange: (v: string) => void;
  readonly onSubmitRouteStudio: (e: React.FormEvent) => void;
  readonly onSubmitRouteModal: (e: React.FormEvent) => void;
}

export const DirectoryModals: React.FC<DirectoryModalsProps> = (props) => (
  <>
    <PkFullscreenDialog
      open={props.routeStudioOpen}
      title="Estudio de Corredores Logísticos y Materiales a Granel"
      subtitle="Configura nuevos materiales, productos industriales o rutas origen-destino para los tiquetes de pesaje."
      badge={{ label: props.nextRouteCode, tone: 'emerald' }}
      onClose={props.onCloseRouteStudio}
    >
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">🛣️ Definir Corredor Logístico o Tipo de Carga</div>
        </div>
        <div className="pk-card-body">
          <RouteForm
            nextCode={props.nextRouteCode}
            description={props.routeDesc}
            onDescriptionChange={props.onRouteDescChange}
            origin={props.origin}
            onOriginChange={props.onOriginChange}
            destination={props.destination}
            onDestinationChange={props.onDestinationChange}
            busy={props.busy}
            variant="studio"
            onCancel={props.onCloseRouteStudio}
            onSubmit={props.onSubmitRouteStudio}
          />
        </div>
      </div>
    </PkFullscreenDialog>

    <PkModal
      open={props.showVehicleModal}
      title="Registrar Nuevo Tractocamión"
      onClose={props.onCloseVehicleModal}
    >
      <VehicleForm
        nextCode={props.nextVehicleCode}
        plate={props.vehPlate}
        onPlateChange={props.onVehPlateChange}
        brand={props.vehBrand}
        onBrandChange={props.onVehBrandChange}
        axle={props.vehAxle}
        onAxleChange={props.onVehAxleChange}
        tare={props.vehTare}
        onTareChange={props.onVehTareChange}
        busy={props.busy}
        variant="modal"
        onCancel={props.onCloseVehicleModal}
        onSubmit={props.onSubmitVehicleModal}
      />
    </PkModal>

    <PkModal
      open={props.showDriverModal}
      title="Registrar Nuevo Conductor"
      onClose={props.onCloseDriverModal}
    >
      <DriverForm
        nextCode={props.nextDriverCode}
        name={props.drvName}
        onNameChange={props.onDrvNameChange}
        docNumber={props.drvDoc}
        onDocNumberChange={props.onDrvDocChange}
        category={props.drvCat}
        onCategoryChange={props.onDrvCatChange}
        phone={props.drvPhone}
        onPhoneChange={props.onDrvPhoneChange}
        busy={props.busy}
        variant="modal"
        onCancel={props.onCloseDriverModal}
        onSubmit={props.onSubmitDriverModal}
      />
    </PkModal>

    <PkModal
      open={props.showCarrierModal}
      title="Registrar Nueva Empresa Transportadora"
      onClose={props.onCloseCarrierModal}
    >
      <CarrierForm
        nextCode={props.nextCarrierCode}
        name={props.carName}
        onNameChange={props.onCarNameChange}
        nit={props.carNit}
        onNitChange={props.onCarNitChange}
        city={props.carCity}
        onCityChange={props.onCarCityChange}
        phone={props.carPhone}
        onPhoneChange={props.onCarPhoneChange}
        busy={props.busy}
        variant="modal"
        onCancel={props.onCloseCarrierModal}
        onSubmit={props.onSubmitCarrierModal}
      />
    </PkModal>

    <PkModal
      open={props.showRouteModal}
      title="Registrar Nueva Ruta o Tipo de Carga"
      onClose={props.onCloseRouteModal}
    >
      <RouteForm
        nextCode={props.nextRouteCode}
        description={props.routeDesc}
        onDescriptionChange={props.onRouteDescChange}
        origin={props.origin}
        onOriginChange={props.onOriginChange}
        destination={props.destination}
        onDestinationChange={props.onDestinationChange}
        busy={props.busy}
        variant="modal"
        onCancel={props.onCloseRouteModal}
        onSubmit={props.onSubmitRouteModal}
      />
    </PkModal>
  </>
);
