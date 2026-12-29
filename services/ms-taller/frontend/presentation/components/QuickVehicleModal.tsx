import React, { type FormEvent } from 'react';
import {
  PkAutoCodeInput,
  PkModal,
  PkSelect,
  PkSimpleSelect,
} from '@platform/ui-sdk';
import { VEHICLE_TYPE_OPTIONS, type CustomerOption } from '../../domain/models';

export interface QuickVehicleModalProps {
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

export const QuickVehicleModal: React.FC<QuickVehicleModalProps> = ({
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
  <PkModal open={open} title="Registrar Nueva Placa y Hoja de Vida" onClose={onClose}>
    <form onSubmit={onSubmit} className="pk-form-grid cols-2">
      <PkAutoCodeInput label="Código Vehículo" value={nextVehicleCode} />

      <div className="pk-field">
        <label>Placa del Vehículo *</label>
        <input
          required
          value={vehPlate}
          onChange={(e) => onPlateChange(e.target.value.toUpperCase())}
          placeholder="Ej: KLP842"
        />
      </div>

      <div className="pk-field">
        <label>Marca y Línea *</label>
        <input
          required
          value={vehBrand}
          onChange={(e) => onBrandChange(e.target.value)}
          placeholder="Ej: Renault Duster Intens 1.3T"
        />
      </div>

      <PkSimpleSelect
        label="Clase de Vehículo"
        value={vehType}
        onChange={onTypeChange}
        options={VEHICLE_TYPE_OPTIONS}
      />

      {customers.length > 0 && (
        <PkSelect
          label="Directorio Clientes (Opcional)"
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
        <label>Nombre Propietario / Empresa</label>
        <input
          value={vehCustomerName}
          onChange={(e) => onCustomerNameChange(e.target.value)}
          placeholder="Ej: Transportes Sabana S.A.S."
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
        <label>Vencimiento SOAT</label>
        <input type="date" value={vehSoat} onChange={(e) => onSoatChange(e.target.value)} />
      </div>

      <div className="pk-form-actions">
        <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
          Cancelar
        </button>
        <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
          {busy ? 'Guardando...' : '💾 Registrar Placa'}
        </button>
      </div>
    </form>
  </PkModal>
);
