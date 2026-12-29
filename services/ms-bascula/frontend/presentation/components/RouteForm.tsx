import React from 'react';
import { PkAutoCodeInput } from '@platform/ui-sdk';

export interface RouteFormProps {
  readonly nextCode: string;
  readonly description: string;
  readonly onDescriptionChange: (v: string) => void;
  readonly origin: string;
  readonly onOriginChange: (v: string) => void;
  readonly destination: string;
  readonly onDestinationChange: (v: string) => void;
  readonly busy: boolean;
  readonly variant: 'studio' | 'modal';
  readonly onCancel: () => void;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const RouteForm: React.FC<RouteFormProps> = ({
  nextCode,
  description,
  onDescriptionChange,
  origin,
  onOriginChange,
  destination,
  onDestinationChange,
  busy,
  variant,
  onCancel,
  onSubmit,
}) => (
  <form onSubmit={onSubmit} className="pk-form-grid cols-2">
    <PkAutoCodeInput label={variant === 'studio' ? 'Código Carga / Ruta' : 'Código Ruta'} value={nextCode} />
    <div className="pk-field">
      <label>{variant === 'studio' ? 'Descripción de Carga o Material *' : 'Descripción de Carga *'}</label>
      <input
        required
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
        placeholder={variant === 'studio' ? 'Ej: Carbón Térmico Granulado / Maíz Amarillo a Granel' : undefined}
      />
    </div>
    <div className="pk-field">
      <label>{variant === 'studio' ? 'Origen Logístico' : 'Origen'}</label>
      <input
        value={origin}
        onChange={(e) => onOriginChange(e.target.value)}
        placeholder={variant === 'studio' ? 'Ej: Puerto Buenaventura' : undefined}
      />
    </div>
    <div className="pk-field">
      <label>{variant === 'studio' ? 'Destino Final' : 'Destino'}</label>
      <input
        value={destination}
        onChange={(e) => onDestinationChange(e.target.value)}
        placeholder={variant === 'studio' ? 'Ej: Planta Industrial Sabana' : undefined}
      />
    </div>
    <div className="pk-form-actions">
      <button type="button" className="pk-btn pk-btn-outline" onClick={onCancel} disabled={busy}>
        Cancelar
      </button>
      <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
        {variant === 'studio' ? '➕ Guardar Ruta / Carga' : '💾 Guardar Ruta'}
      </button>
    </div>
  </form>
);
