import React from 'react';
import { PkAutoCodeInput, PkSimpleSelect } from '@platform/ui-sdk';
import { AXLE_OPTIONS, LICENSE_OPTIONS } from '../../domain/models';

export interface VehicleFormProps {
  readonly nextCode: string;
  readonly plate: string;
  readonly onPlateChange: (v: string) => void;
  readonly brand: string;
  readonly onBrandChange: (v: string) => void;
  readonly axle: string;
  readonly onAxleChange: (v: string) => void;
  readonly tare: string;
  readonly onTareChange: (v: string) => void;
  readonly busy: boolean;
  readonly variant: 'studio' | 'modal';
  readonly onCancel: () => void;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const VehicleForm: React.FC<VehicleFormProps> = ({
  nextCode,
  plate,
  onPlateChange,
  brand,
  onBrandChange,
  axle,
  onAxleChange,
  tare,
  onTareChange,
  busy,
  variant,
  onCancel,
  onSubmit,
}) => (
  <form onSubmit={onSubmit} className="pk-form-grid cols-2">
    <PkAutoCodeInput label="Código Flota" value={nextCode} />
    <div className="pk-field">
      <label>{variant === 'studio' ? 'Placa Vehicular *' : 'Placa *'}</label>
      <input
        required
        value={plate}
        onChange={(e) => onPlateChange(e.target.value.toUpperCase())}
        placeholder="Ej: TRK945"
      />
    </div>
    <div className="pk-field">
      <label>Marca y Línea *</label>
      <input
        required
        value={brand}
        onChange={(e) => onBrandChange(e.target.value)}
        placeholder={variant === 'studio' ? 'Ej: Freightliner Cascadia DD15' : 'Ej: Kenworth T800'}
      />
    </div>
    <PkSimpleSelect label="Configuración Ejes" value={axle} onChange={onAxleChange} options={AXLE_OPTIONS} />
    <div className="pk-field pk-col-span-full">
      <label>Peso Tara Referencia (kg) *</label>
      <input
        required
        type="number"
        min="500"
        step={variant === 'studio' ? '50' : undefined}
        value={tare}
        onChange={(e) => onTareChange(e.target.value)}
      />
    </div>
    <div className="pk-form-actions">
      <button type="button" className="pk-btn pk-btn-outline" onClick={onCancel} disabled={busy}>
        Cancelar
      </button>
      <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
        {variant === 'studio' ? '💾 Guardar Tractocamión' : '💾 Guardar Camión'}
      </button>
    </div>
  </form>
);

export interface DriverFormProps {
  readonly nextCode: string;
  readonly name: string;
  readonly onNameChange: (v: string) => void;
  readonly docNumber: string;
  readonly onDocNumberChange: (v: string) => void;
  readonly category: string;
  readonly onCategoryChange: (v: string) => void;
  readonly phone: string;
  readonly onPhoneChange: (v: string) => void;
  readonly busy: boolean;
  readonly variant: 'studio' | 'modal';
  readonly onCancel: () => void;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const DriverForm: React.FC<DriverFormProps> = ({
  nextCode,
  name,
  onNameChange,
  docNumber,
  onDocNumberChange,
  category,
  onCategoryChange,
  phone,
  onPhoneChange,
  busy,
  variant,
  onCancel,
  onSubmit,
}) => (
  <form onSubmit={onSubmit} className="pk-form-grid cols-2">
    <PkAutoCodeInput label="Código Conductor" value={nextCode} />
    <div className="pk-field">
      <label>Nombre Completo *</label>
      <input
        required
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        placeholder={variant === 'studio' ? 'Ej: Álvaro Ríos' : undefined}
      />
    </div>
    <div className="pk-field">
      <label>{variant === 'studio' ? 'Cédula / Documento *' : 'Documento / Cédula *'}</label>
      <input
        required
        value={docNumber}
        onChange={(e) => onDocNumberChange(e.target.value)}
        placeholder={variant === 'studio' ? 'Ej: 79.812.304' : undefined}
      />
    </div>
    <PkSimpleSelect
      label="Categoría Licencia"
      value={category}
      onChange={onCategoryChange}
      options={LICENSE_OPTIONS}
    />
    <div className="pk-field pk-col-span-full">
      <label>{variant === 'studio' ? 'Teléfono Móvil' : 'Teléfono'}</label>
      <input
        value={phone}
        onChange={(e) => onPhoneChange(e.target.value)}
        placeholder={variant === 'studio' ? 'Ej: 3124009911' : undefined}
      />
    </div>
    <div className="pk-form-actions">
      <button type="button" className="pk-btn pk-btn-outline" onClick={onCancel} disabled={busy}>
        Cancelar
      </button>
      <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
        💾 Guardar Conductor
      </button>
    </div>
  </form>
);

export interface CarrierFormProps {
  readonly nextCode: string;
  readonly name: string;
  readonly onNameChange: (v: string) => void;
  readonly nit: string;
  readonly onNitChange: (v: string) => void;
  readonly city: string;
  readonly onCityChange: (v: string) => void;
  readonly phone: string;
  readonly onPhoneChange: (v: string) => void;
  readonly busy: boolean;
  readonly variant: 'studio' | 'modal';
  readonly onCancel: () => void;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const CarrierForm: React.FC<CarrierFormProps> = ({
  nextCode,
  name,
  onNameChange,
  nit,
  onNitChange,
  city,
  onCityChange,
  phone,
  onPhoneChange,
  busy,
  variant,
  onCancel,
  onSubmit,
}) => (
  <form onSubmit={onSubmit} className="pk-form-grid cols-2">
    <PkAutoCodeInput label="Código Transportadora" value={nextCode} />
    <div className="pk-field">
      <label>Razón Social *</label>
      <input
        required
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        placeholder={variant === 'studio' ? 'Ej: Expreso Andino de Carga S.A.S.' : undefined}
      />
    </div>
    <div className="pk-field">
      <label>NIT *</label>
      <input
        required
        value={nit}
        onChange={(e) => onNitChange(e.target.value)}
        placeholder={variant === 'studio' ? 'Ej: 900.812.441-9' : undefined}
      />
    </div>
    <div className="pk-field">
      <label>{variant === 'studio' ? 'Ciudad Sede' : 'Ciudad'}</label>
      <input
        value={city}
        onChange={(e) => onCityChange(e.target.value)}
        placeholder={variant === 'studio' ? 'Ej: Bogotá D.C.' : undefined}
      />
    </div>
    <div className="pk-field pk-col-span-full">
      <label>{variant === 'studio' ? 'Teléfono Contacto' : 'Teléfono'}</label>
      <input
        value={phone}
        onChange={(e) => onPhoneChange(e.target.value)}
        placeholder={variant === 'studio' ? 'Ej: 6017428800' : undefined}
      />
    </div>
    <div className="pk-form-actions">
      <button type="button" className="pk-btn pk-btn-outline" onClick={onCancel} disabled={busy}>
        Cancelar
      </button>
      <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
        💾 Guardar Transportadora
      </button>
    </div>
  </form>
);

export { RouteForm, type RouteFormProps } from './RouteForm';
