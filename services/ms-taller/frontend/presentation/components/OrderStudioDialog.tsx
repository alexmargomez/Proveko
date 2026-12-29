import React, { type FormEvent } from 'react';
import {
  FeatureGate,
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkSelect,
  PkTypeCards,
  formatCop,
} from '@platform/ui-sdk';
import {
  ORDER_INTAKE_TYPES,
  type OrderIntakeType,
  type Vehicle,
  type Worker,
} from '../../domain/models';
import { OrderIntakeSection } from './OrderIntakeSection';

export interface OrderStudioDialogProps {
  open: boolean;
  busy: boolean;
  nextOrderCode: string;
  vehicles: readonly Vehicle[];
  workers: readonly Worker[];
  orderIntakeType: OrderIntakeType;
  vehicleId: string;
  workerId: string;
  ownerNameOverride: string;
  currentKm: string;
  serviceDesc: string;
  totalEstimated: string;
  correctiveSystem: string;
  laborEstimate: string;
  partsEstimate: string;
  diagnosticScope: string;
  reportedSymptom: string;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  onIntakeTypeChange: (key: string) => void;
  onVehicleChange: (newVehId: string) => void;
  onWorkerChange: (val: string) => void;
  onOwnerNameChange: (val: string) => void;
  onCurrentKmChange: (val: string) => void;
  onServiceDescChange: (val: string) => void;
  onTotalEstimatedChange: (val: string) => void;
  onCorrectiveSystemChange: (val: string) => void;
  onSyncCorrectiveTotals: (nextLabor: string, nextParts: string) => void;
  onDiagnosticScopeChange: (val: string) => void;
  onReportedSymptomChange: (val: string) => void;
  onOpenNewVehicleModal: () => void;
}

export const OrderStudioDialog: React.FC<OrderStudioDialogProps> = ({
  open,
  busy,
  nextOrderCode,
  vehicles,
  workers,
  orderIntakeType,
  vehicleId,
  workerId,
  ownerNameOverride,
  currentKm,
  serviceDesc,
  totalEstimated,
  correctiveSystem,
  laborEstimate,
  partsEstimate,
  diagnosticScope,
  reportedSymptom,
  onClose,
  onSubmit,
  onIntakeTypeChange,
  onVehicleChange,
  onWorkerChange,
  onOwnerNameChange,
  onCurrentKmChange,
  onServiceDescChange,
  onTotalEstimatedChange,
  onCorrectiveSystemChange,
  onSyncCorrectiveTotals,
  onDiagnosticScopeChange,
  onReportedSymptomChange,
  onOpenNewVehicleModal,
}) => {
  const suggestedNextOilKm = Math.max(0, Number(currentKm || 0)) + 5000;

  return (
    <PkFullscreenDialog
      open={open}
      title="Estudio de Recepción Vehicular y Orden de Trabajo"
      subtitle="Selecciona la modalidad de ingreso para habilitar únicamente los controles técnicos requeridos."
      badge={{ label: nextOrderCode, tone: 'blue' }}
      onClose={onClose}
      subheader={
        <PkTypeCards
          label="1. Modalidad de Ingreso a Bahía"
          options={ORDER_INTAKE_TYPES}
          value={orderIntakeType}
          onChange={onIntakeTypeChange}
          disabled={busy}
        />
      }
      footerLeft={
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--pk-muted)', fontWeight: 700 }}>ORDEN</div>
            <div style={{ fontWeight: 900, color: 'var(--pk-navy)' }}>{nextOrderCode}</div>
          </div>
          <FeatureGate module="tablero_ordenes" feature="alerta_cambio_aceite">
            <span className="pk-badge pk-badge-amber">
              🛢️ Próximo Aceite: {suggestedNextOilKm.toLocaleString('es-CO')} km
            </span>
          </FeatureGate>
          <div>
            <div style={{ fontSize: 11, color: 'var(--pk-muted)', fontWeight: 700 }}>VALOR ESTIMADO</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--pk-emerald)' }}>
              {formatCop(Number(totalEstimated || 0))}
            </div>
          </div>
        </div>
      }
      footerActions={
        <>
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button
            type="submit"
            form="taller-order-studio-form"
            className="pk-btn pk-btn-primary"
            disabled={busy}
          >
            {busy ? 'Ingresando...' : '🚘 Ingresar Vehículo a Bahía de Recepción'}
          </button>
        </>
      }
    >
      <form id="taller-order-studio-form" onSubmit={onSubmit} className="pk-stack">
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">2. Identificación del Vehículo, Odómetro y Especialista</div>
          </div>
          <div className="pk-card-body">
            <div className="pk-form-grid">
              <PkAutoCodeInput label="Consecutivo Orden" value={nextOrderCode} />
              <PkSelect
                label="Placa / Vehículo *"
                items={[...vehicles]}
                value={vehicleId}
                onChange={onVehicleChange}
                getValue={(v) => v.id}
                getLabel={(v) => `${v.plate} — ${v.brand} (${v.currentKm.toLocaleString('es-CO')} km)`}
                onCreateNew={onOpenNewVehicleModal}
                createLabel="+ Registrar Nueva Placa"
                searchable
              />
              <PkSelect
                label="Especialista / Bahía Asignada"
                items={[...workers]}
                value={workerId}
                onChange={onWorkerChange}
                getValue={(w) => w.id}
                getLabel={(w) => `${w.name} (${w.specialty})`}
                emptyLabel="Sin asignar / Taller General"
                searchable
              />
              <div className="pk-field">
                <label>Titular / Empresa Cliente</label>
                <input
                  value={ownerNameOverride}
                  onChange={(e) => onOwnerNameChange(e.target.value)}
                  placeholder="Nombre del titular o empresa"
                />
              </div>
              <div className="pk-field">
                <label>Kilometraje Actual de Ingreso *</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={currentKm}
                  onChange={(e) => onCurrentKmChange(e.target.value)}
                />
              </div>
              <div className="pk-field">
                <label>Valor Total Estimado (COP) *</label>
                <input
                  required
                  type="number"
                  min="0"
                  step="1000"
                  value={totalEstimated}
                  onChange={(e) => onTotalEstimatedChange(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>

        <OrderIntakeSection
          orderIntakeType={orderIntakeType}
          serviceDesc={serviceDesc}
          correctiveSystem={correctiveSystem}
          laborEstimate={laborEstimate}
          partsEstimate={partsEstimate}
          diagnosticScope={diagnosticScope}
          reportedSymptom={reportedSymptom}
          onServiceDescChange={onServiceDescChange}
          onTotalEstimatedChange={onTotalEstimatedChange}
          onCorrectiveSystemChange={onCorrectiveSystemChange}
          onSyncCorrectiveTotals={onSyncCorrectiveTotals}
          onDiagnosticScopeChange={onDiagnosticScopeChange}
          onReportedSymptomChange={onReportedSymptomChange}
        />
      </form>
    </PkFullscreenDialog>
  );
};
