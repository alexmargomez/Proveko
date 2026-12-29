import React, { useMemo } from 'react';
import {
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkProgressBar,
  PkSelect,
  PkTypeCards,
} from '@platform/ui-sdk';
import {
  AXLE_STUDIO_CARDS,
  type CargoRoute,
  type Carrier,
  type Driver,
  type HeavyVehicle,
} from '../../domain/models';
import { orderVehiclesForAxle, shortAxleBadge } from '../../domain/rules';
import { WeighStudioLedBar } from './WeighStudioLedBar';

export interface WeighStudioDialogProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly nextTicketCode: string;
  readonly studioAxleType: string;
  readonly onSelectStudioAxle: (axleKey: string) => void;
  readonly vehicles: readonly HeavyVehicle[];
  readonly drivers: readonly Driver[];
  readonly carriers: readonly Carrier[];
  readonly routes: readonly CargoRoute[];
  readonly vehicleId: string;
  readonly onSelectVehicle: (id: string) => void;
  readonly driverId: string;
  readonly onDriverChange: (id: string) => void;
  readonly carrierId: string;
  readonly onCarrierChange: (id: string) => void;
  readonly cargoId: string;
  readonly onCargoChange: (id: string) => void;
  readonly humidityPct: string;
  readonly onHumidityChange: (v: string) => void;
  readonly grossKg: string;
  readonly onGrossChange: (v: string) => void;
  readonly tareKg: string;
  readonly onTareChange: (v: string) => void;
  readonly grossNumeric: number;
  readonly tareNumeric: number;
  readonly liveNetKg: number;
  readonly liveNetTons: string;
  readonly maxLegalGrossKg: number;
  readonly grossCapacityPct: number;
  readonly onOpenVehicleModal: () => void;
  readonly onOpenDriverModal: () => void;
  readonly onOpenCarrierModal: () => void;
  readonly onOpenRouteModal: () => void;
  readonly onClose: () => void;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const WeighStudioDialog: React.FC<WeighStudioDialogProps> = ({
  open,
  busy,
  nextTicketCode,
  studioAxleType,
  onSelectStudioAxle,
  vehicles,
  drivers,
  carriers,
  routes,
  vehicleId,
  onSelectVehicle,
  driverId,
  onDriverChange,
  carrierId,
  onCarrierChange,
  cargoId,
  onCargoChange,
  humidityPct,
  onHumidityChange,
  grossKg,
  onGrossChange,
  tareKg,
  onTareChange,
  grossNumeric,
  tareNumeric,
  liveNetKg,
  liveNetTons,
  maxLegalGrossKg,
  grossCapacityPct,
  onOpenVehicleModal,
  onOpenDriverModal,
  onOpenCarrierModal,
  onOpenRouteModal,
  onClose,
  onSubmit,
}) => {
  const studioOrderedVehicles = useMemo(
    () => orderVehiclesForAxle(vehicles, studioAxleType),
    [vehicles, studioAxleType]
  );

  return (
    <PkFullscreenDialog
      open={open}
      title="Cabina Industrial de Pesaje y Destare Oficial"
      subtitle="Selecciona la configuración de ejes del vehículo, verifica la lectura LED de plataforma y emite el tiquete certificado."
      badge={{ label: nextTicketCode, tone: 'emerald' }}
      onClose={onClose}
      subheader={
        <PkTypeCards
          label="1. Configuración Vehicular y Capacidad de Ejes en Plataforma"
          options={AXLE_STUDIO_CARDS}
          value={studioAxleType}
          onChange={onSelectStudioAxle}
        />
      }
      footerLeft={
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span className={`pk-badge ${liveNetKg > 0 ? 'pk-badge-emerald' : 'pk-badge-rose'}`}>
            {liveNetKg > 0
              ? `NETO CERTIFICADO: ${liveNetKg.toLocaleString('es-CO')} KG (${liveNetTons} t)`
              : 'ALERTA: EL PESO BRUTO DEBE SUPERAR LA TARA'}
          </span>
          <span style={{ fontSize: 12.5, color: '#64748b' }}>
            Tope referencial configuración seleccionada: {maxLegalGrossKg.toLocaleString('es-CO')} kg
          </span>
        </div>
      }
      footerActions={
        <>
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button
            type="submit"
            form="pk-weigh-studio-form"
            className="pk-btn pk-btn-primary"
            disabled={busy || liveNetKg <= 0}
          >
            {busy ? 'Emitiendo Tiquete...' : '⚖️ Emitir Tiquete Oficial de Báscula'}
          </button>
        </>
      }
    >
      <WeighStudioLedBar
        grossNumeric={grossNumeric}
        tareNumeric={tareNumeric}
        liveNetKg={liveNetKg}
        liveNetTons={liveNetTons}
      />

      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">2. Datos de Unidad, Operador, Manifiesto y Lecturas de Celda</div>
          <div style={{ width: 280 }}>
            <PkProgressBar
              label="Ocupación sobre capacidad eje"
              valueLabel={`${Math.min(100, Math.round(grossCapacityPct))}%`}
              pct={grossCapacityPct}
              tone={grossNumeric > maxLegalGrossKg ? 'rose' : 'emerald'}
            />
          </div>
        </div>
        <div className="pk-card-body">
          <form id="pk-weigh-studio-form" onSubmit={onSubmit} className="pk-form-grid">
            <PkAutoCodeInput label="N° Tiquete Báscula" value={nextTicketCode} />

            <PkSelect
              label="Placa Tractocamión *"
              items={studioOrderedVehicles}
              value={vehicleId}
              onChange={onSelectVehicle}
              getValue={(v) => v.id}
              getLabel={(v) =>
                `${v.plate} — ${v.brand} · ${shortAxleBadge(v.axleConfig)} (Tara: ${v.referenceTareKg.toLocaleString(
                  'es-CO'
                )} kg)`
              }
              onCreateNew={onOpenVehicleModal}
              createLabel="+ Nuevo Camión"
              searchable
            />

            <PkSelect
              label="Conductor Asignado *"
              items={[...drivers]}
              value={driverId}
              onChange={onDriverChange}
              getValue={(d) => d.id}
              getLabel={(d) => `${d.name} (${d.docNumber} · Lic. ${d.licenseCategory})`}
              onCreateNew={onOpenDriverModal}
              createLabel="+ Nuevo Conductor"
              searchable
            />

            <PkSelect
              label="Empresa Transportadora *"
              items={[...carriers]}
              value={carrierId}
              onChange={onCarrierChange}
              getValue={(c) => c.id}
              getLabel={(c) => `${c.name} (${c.nit})`}
              onCreateNew={onOpenCarrierModal}
              createLabel="+ Nueva Transportadora"
              searchable
            />

            <PkSelect
              label="Carga / Ruta de Manifiesto *"
              items={[...routes]}
              value={cargoId}
              onChange={onCargoChange}
              getValue={(r) => r.id}
              getLabel={(r) =>
                r.origin && r.destination
                  ? `${r.code} — ${r.description} (${r.origin} -> ${r.destination})`
                  : `${r.code} — ${r.description}`
              }
              onCreateNew={onOpenRouteModal}
              createLabel="+ Nueva Ruta"
              searchable
            />

            <div className="pk-field">
              <label>Humedad Referencial Muestra (%)</label>
              <input
                type="number"
                min="0"
                max="45"
                step="0.1"
                value={humidityPct}
                onChange={(e) => onHumidityChange(e.target.value)}
              />
            </div>

            <div className="pk-field">
              <label>Peso Bruto en Plataforma (kg) *</label>
              <input
                required
                type="number"
                min="1"
                step="10"
                value={grossKg}
                onChange={(e) => onGrossChange(e.target.value)}
              />
            </div>

            <div className="pk-field">
              <label>Peso Tara Vehículo Vacío (kg) *</label>
              <input
                required
                type="number"
                min="1"
                step="10"
                value={tareKg}
                onChange={(e) => onTareChange(e.target.value)}
              />
            </div>

            <div className="pk-field">
              <label>Lecturas Rápidas de Plataforma</label>
              <div className="pk-row-actions">
                <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => onGrossChange('16200')}>
                  16.2 t (C2)
                </button>
                <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => onGrossChange('27500')}>
                  27.5 t (C3)
                </button>
                <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => onGrossChange('51200')}>
                  51.2 t (3S3)
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </PkFullscreenDialog>
  );
};
