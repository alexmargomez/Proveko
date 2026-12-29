import React from 'react';
import { PkFullscreenDialog, PkTypeCards } from '@platform/ui-sdk';
import { FLEET_STUDIO_CARDS } from '../../domain/models';
import { CarrierForm, DriverForm, VehicleForm } from './DirectoryForms';

export interface FleetStudioDialogProps {
  readonly open: boolean;
  readonly entity: string;
  readonly onEntityChange: (entity: string) => void;
  readonly onClose: () => void;
  readonly busy: boolean;
  readonly nextVehicleCode: string;
  readonly vehPlate: string;
  readonly onVehPlateChange: (v: string) => void;
  readonly vehBrand: string;
  readonly onVehBrandChange: (v: string) => void;
  readonly vehAxle: string;
  readonly onVehAxleChange: (v: string) => void;
  readonly vehTare: string;
  readonly onVehTareChange: (v: string) => void;
  readonly onSubmitVehicle: (e: React.FormEvent) => void;
  readonly nextDriverCode: string;
  readonly drvName: string;
  readonly onDrvNameChange: (v: string) => void;
  readonly drvDoc: string;
  readonly onDrvDocChange: (v: string) => void;
  readonly drvCat: string;
  readonly onDrvCatChange: (v: string) => void;
  readonly drvPhone: string;
  readonly onDrvPhoneChange: (v: string) => void;
  readonly onSubmitDriver: (e: React.FormEvent) => void;
  readonly nextCarrierCode: string;
  readonly carName: string;
  readonly onCarNameChange: (v: string) => void;
  readonly carNit: string;
  readonly onCarNitChange: (v: string) => void;
  readonly carCity: string;
  readonly onCarCityChange: (v: string) => void;
  readonly carPhone: string;
  readonly onCarPhoneChange: (v: string) => void;
  readonly onSubmitCarrier: (e: React.FormEvent) => void;
}

export const FleetStudioDialog: React.FC<FleetStudioDialogProps> = (props) => (
  <PkFullscreenDialog
    open={props.open}
    title="Estudio de Vinculación de Flota, Operadores y Transportadoras"
    subtitle="Selecciona el tipo de ficha logística que deseas habilitar para pesaje en báscula."
    badge={{ label: 'Directorio Logístico', tone: 'blue' }}
    onClose={props.onClose}
    subheader={
      <PkTypeCards
        label="Tipo de Registro Logístico"
        options={FLEET_STUDIO_CARDS}
        value={props.entity}
        onChange={props.onEntityChange}
      />
    }
  >
    {props.entity === 'vehicle' && (
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">🚛 Ficha Técnica de Tractocamión / Unidad Pesada</div>
          <span className="pk-badge pk-badge-blue">{props.nextVehicleCode}</span>
        </div>
        <div className="pk-card-body">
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
            variant="studio"
            onCancel={props.onClose}
            onSubmit={props.onSubmitVehicle}
          />
        </div>
      </div>
    )}

    {props.entity === 'driver' && (
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">🪪 Ficha de Conductor de Carga Pesada</div>
          <span className="pk-badge pk-badge-emerald">{props.nextDriverCode}</span>
        </div>
        <div className="pk-card-body">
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
            variant="studio"
            onCancel={props.onClose}
            onSubmit={props.onSubmitDriver}
          />
        </div>
      </div>
    )}

    {props.entity === 'carrier' && (
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">🏢 Ficha Corporativa de Empresa Transportadora</div>
          <span className="pk-badge pk-badge-amber">{props.nextCarrierCode}</span>
        </div>
        <div className="pk-card-body">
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
            variant="studio"
            onCancel={props.onClose}
            onSubmit={props.onSubmitCarrier}
          />
        </div>
      </div>
    )}
  </PkFullscreenDialog>
);
