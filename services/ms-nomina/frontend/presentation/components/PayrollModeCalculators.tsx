import React from 'react';
import { SPECIAL_BONUS_PRESETS } from '../../domain/models';

export interface PayrollModeCalculatorsProps {
  readonly payrollModeType: string;
  readonly extraHoursCount: string;
  readonly extraHourRate: string;
  readonly commissionValue: string;
  readonly specialBonusAmount: string;
  readonly onSyncExtras: (hours: string, rate: string, commission: string) => void;
  readonly onSpecialBonusChange: (amount: string) => void;
}

export const PayrollModeCalculators: React.FC<PayrollModeCalculatorsProps> = ({
  payrollModeType,
  extraHoursCount,
  extraHourRate,
  commissionValue,
  specialBonusAmount,
  onSyncExtras,
  onSpecialBonusChange,
}) => {
  if (payrollModeType === 'extras_comisiones') {
    return (
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">⏱️ Calculadora Asistida de Horas Extra y Comisiones</div>
          <span className="pk-badge pk-badge-blue">Se suma automáticamente a Bonificaciones / Auxilios</span>
        </div>
        <div className="pk-card-body">
          <div className="pk-form-grid">
            <div className="pk-field">
              <label>Cantidad Horas Extra / Recargos</label>
              <input
                type="number"
                min="0"
                step="1"
                value={extraHoursCount}
                onChange={(e) => onSyncExtras(e.target.value, extraHourRate, commissionValue)}
              />
            </div>
            <div className="pk-field">
              <label>Valor Hora Extra Promedio ($)</label>
              <input
                type="number"
                min="0"
                step="500"
                value={extraHourRate}
                onChange={(e) => onSyncExtras(extraHoursCount, e.target.value, commissionValue)}
              />
            </div>
            <div className="pk-field">
              <label>Comisiones de Ventas / Auxilio ($)</label>
              <input
                type="number"
                min="0"
                step="1000"
                value={commissionValue}
                onChange={(e) => onSyncExtras(extraHoursCount, extraHourRate, e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (payrollModeType === 'bonificacion_especial') {
    return (
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">🎯 Parámetros de Bonificación o Reconocimiento Especial</div>
          <span className="pk-badge pk-badge-emerald">Incentivo del Periodo</span>
        </div>
        <div className="pk-card-body">
          <div className="pk-form-grid cols-2">
            <div className="pk-field">
              <label>Monto de Bonificación / Incentivo ($)</label>
              <input
                type="number"
                min="0"
                step="5000"
                value={specialBonusAmount}
                onChange={(e) => onSpecialBonusChange(e.target.value)}
              />
            </div>
            <div className="pk-field">
              <label>Plantillas Rápidas de Incentivo</label>
              <div className="pk-row-actions">
                {SPECIAL_BONUS_PRESETS.map((preset) => (
                  <button
                    key={preset.amount}
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    onClick={() => onSpecialBonusChange(preset.amount)}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
