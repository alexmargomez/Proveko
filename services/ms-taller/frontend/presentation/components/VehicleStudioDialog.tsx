import React, { type FormEvent } from 'react';
import {
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkSelect,
  PkTypeCards,
} from '@platform/ui-sdk';
import { VEHICLE_TYPE_CARDS, type CustomerOption } from '../../domain/models';

export interface VehicleStudioDialogProps {
  open: boolean;
  busy: boolean;
  nextVehicleCode: string;
  customers: readonly CustomerOption[];
  vehPlate: string;
  vehBrand: string;
  vehType: string;
  vehCustomerName: string;
  vehCustomerId: string;
  vehKm: string;
  vehSoat: string;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  onPlateChange: (val: string) => void;
  onBrandChange: (val: string) => void;
  onTypeChange: (val: string) => void;
  onCustomerNameChange: (val: string) => void;
  onCustomerIdChange: (val: string) => void;
  onKmChange: (val: string) => void;
  onSoatChange: (val: string) => void;
}

export const VehicleStudioDialog: React.FC<VehicleStudioDialogProps> = ({
  open,
  busy,
  nextVehicleCode,
  customers,
  vehPlate,
  vehBrand,
  vehType,
  vehCustomerName,
  vehCustomerId,
  vehKm,
  vehSoat,
  onClose,
  onSubmit,
  onPlateChange,
  onBrandChange,
  onTypeChange,
  onCustomerNameChange,
  onCustomerIdChange,
  onKmChange,
  onSoatChange,
}) => (
  <PkFullscreenDialog
    open={open}
    title="Estudio de Vinculación de Flota y Hoja de Vida Vehicular"
    subtitle="Registra la ficha técnica del vehículo, su titular y alertas preventivas de SOAT y lubricación."
    badge={{ label: nextVehicleCode, tone: 'emerald' }}
    onClose={onClose}
    subheader={
      <PkTypeCards
        label="1. Clasificación del Vehículo"
        options={VEHICLE_TYPE_CARDS}
        value={vehType}
        onChange={onTypeChange}
        disabled={busy}
      />
    }
    footerLeft={
      <span className="pk-badge pk-badge-amber">
        🛢️ Próximo cambio de aceite calculado automáticamente a +5.000 km
      </span>
    }
    footerActions={
      <>
        <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
          Cancelar
        </button>
        <button
          type="submit"
          form="taller-vehicle-studio-form"
          className="pk-btn pk-btn-primary"
          disabled={busy}
        >
          {busy ? 'Guardando...' : '💾 Guardar Hoja de Vida Vehicular'}
        </button>
      </>
    }
  >
    <form id="taller-vehicle-studio-form" onSubmit={onSubmit} className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">2. Datos Técnicos de Placa, Odómetro y Vigencia Legal</div>
      </div>
      <div className="pk-card-body">
        <div className="pk-form-grid cols-2">
          <PkAutoCodeInput label="Código Vehículo" value={nextVehicleCode} />
          <div className="pk-field">
            <label>Placa del Vehículo *</label>
            <input
              required
              value={vehPlate}
              onChange={(e) => onPlateChange(e.target.value.toUpperCase())}
              placeholder="Ej: JTR920"
            />
          </div>
          <div className="pk-field">
            <label>Marca, Línea y Cilindraje *</label>
            <input
              required
              value={vehBrand}
              onChange={(e) => onBrandChange(e.target.value)}
              placeholder="Ej: Chevrolet Tracker Turbo 1.2"
            />
          </div>
          {customers.length > 0 && (
            <PkSelect
              label="Vincular desde Directorio Clientes (Opcional)"
              items={[...customers]}
              value={vehCustomerId}
              onChange={onCustomerIdChange}
              getValue={(c) => c.id}
              getLabel={(c) => `${c.name} (${c.nit})`}
              emptyLabel="Especificar propietario manual"
              searchable
            />
          )}
          <div className={`pk-field${customers.length === 0 ? ' pk-col-span-full' : ''}`}>
            <label>Nombre Titular / Propietario</label>
            <input
              value={vehCustomerName}
              onChange={(e) => onCustomerNameChange(e.target.value)}
              placeholder="Nombre completo o razón social"
            />
          </div>
          <div className="pk-field">
            <label>Kilometraje Actual *</label>
            <input
              required
              type="number"
              min="0"
              value={vehKm}
              onChange={(e) => onKmChange(e.target.value)}
            />
          </div>
          <div className="pk-field">
            <label>Fecha Vencimiento SOAT</label>
            <input type="date" value={vehSoat} onChange={(e) => onSoatChange(e.target.value)} />
          </div>
        </div>
      </div>
    </form>
  </PkFullscreenDialog>
);
