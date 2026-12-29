import React from 'react';
import { PkSimpleSelect, formatCop } from '@platform/ui-sdk';
import {
  CORRECTIVE_SYSTEM_OPTIONS,
  DIAGNOSTIC_SCOPE_OPTIONS,
  PREVENTIVE_PACKAGES,
  type OrderIntakeType,
} from '../../domain/models';

export interface OrderIntakeSectionProps {
  orderIntakeType: OrderIntakeType;
  serviceDesc: string;
  correctiveSystem: string;
  laborEstimate: string;
  partsEstimate: string;
  diagnosticScope: string;
  reportedSymptom: string;
  onServiceDescChange: (val: string) => void;
  onTotalEstimatedChange: (val: string) => void;
  onCorrectiveSystemChange: (val: string) => void;
  onSyncCorrectiveTotals: (nextLabor: string, nextParts: string) => void;
  onDiagnosticScopeChange: (val: string) => void;
  onReportedSymptomChange: (val: string) => void;
}

export const OrderIntakeSection: React.FC<OrderIntakeSectionProps> = ({
  orderIntakeType,
  serviceDesc,
  correctiveSystem,
  laborEstimate,
  partsEstimate,
  diagnosticScope,
  reportedSymptom,
  onServiceDescChange,
  onTotalEstimatedChange,
  onCorrectiveSystemChange,
  onSyncCorrectiveTotals,
  onDiagnosticScopeChange,
  onReportedSymptomChange,
}) => {
  if (orderIntakeType === 'preventivo') {
    return (
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">3. Plan de Mantenimiento Preventivo y Lubricación</div>
        </div>
        <div className="pk-card-body pk-stack">
          <div>
            <div className="pk-label" style={{ marginBottom: 8 }}>Paquetes rápidos de mantenimiento</div>
            <div className="pk-row-actions">
              {PREVENTIVE_PACKAGES.map((pkg) => (
                <button
                  key={pkg.label}
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  onClick={() => {
                    onServiceDescChange(pkg.desc);
                    onTotalEstimatedChange(pkg.amount);
                  }}
                >
                  {pkg.label} ({formatCop(Number(pkg.amount))})
                </button>
              ))}
            </div>
          </div>
          <div className="pk-field">
            <label>Detalle de Fluidos, Filtros y Trabajos Preventivos *</label>
            <textarea
              required
              value={serviceDesc}
              onChange={(e) => onServiceDescChange(e.target.value)}
              placeholder="Ej: Cambio de aceite sintético 5W-30, filtro de aceite original, inspección de frenos y rotación"
            />
          </div>
        </div>
      </div>
    );
  }

  if (orderIntakeType === 'correctivo') {
    return (
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">3. Intervención Mecánica Correctiva y Presupuesto</div>
        </div>
        <div className="pk-card-body">
          <div className="pk-form-grid">
            <PkSimpleSelect
              label="Sistema Mecánico Principal"
              value={correctiveSystem}
              onChange={onCorrectiveSystemChange}
              options={CORRECTIVE_SYSTEM_OPTIONS}
            />
            <div className="pk-field">
              <label>Mano de Obra Estimada (COP)</label>
              <input
                type="number"
                min="0"
                step="5000"
                value={laborEstimate}
                onChange={(e) => onSyncCorrectiveTotals(e.target.value, partsEstimate)}
              />
            </div>
            <div className="pk-field">
              <label>Repuestos e Insumos Estimados (COP)</label>
              <input
                type="number"
                min="0"
                step="5000"
                value={partsEstimate}
                onChange={(e) => onSyncCorrectiveTotals(laborEstimate, e.target.value)}
              />
            </div>
            <div className="pk-field pk-col-span-full">
              <label>Falla Reportada y Trabajos Correctivos Solicitados *</label>
              <textarea
                required
                value={serviceDesc}
                onChange={(e) => onServiceDescChange(e.target.value)}
                placeholder="Ej: Cambio de pastillas delanteras cerámicas, rectificación de discos y purga de líquido DOT-4"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">3. Protocolo de Escáner Electrónico y Peritaje</div>
      </div>
      <div className="pk-card-body">
        <div className="pk-form-grid cols-2">
          <PkSimpleSelect
            label="Alcance de Diagnóstico"
            value={diagnosticScope}
            onChange={(val) => {
              onDiagnosticScopeChange(val);
              if (!serviceDesc.trim()) onServiceDescChange(val);
            }}
            options={DIAGNOSTIC_SCOPE_OPTIONS}
          />
          <div className="pk-field">
            <label>Testigo Encendido / Síntoma en Ruta</label>
            <input
              value={reportedSymptom}
              onChange={(e) => onReportedSymptomChange(e.target.value)}
              placeholder="Ej: Check Engine activo y pérdida de potencia en frío"
            />
          </div>
          <div className="pk-field pk-col-span-full">
            <label>Puntos de Inspección y Observaciones de Recepción *</label>
            <textarea
              required
              value={serviceDesc}
              onChange={(e) => onServiceDescChange(e.target.value)}
              placeholder="Ej: Lectura completa de módulos OBD-II, medición de compresión y verificación estructural"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
