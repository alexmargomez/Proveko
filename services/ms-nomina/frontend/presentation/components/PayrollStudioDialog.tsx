import React from 'react';
import {
  PkAutoCodeInput,
  PkDistributionStrip,
  PkFullscreenDialog,
  PkProcessNodes,
  PkSelect,
  PkTypeCards,
  formatCop,
} from '@platform/ui-sdk';
import { PAYROLL_TYPE_CARDS, type Employee } from '../../domain/models';
import { PayrollModeCalculators } from './PayrollModeCalculators';

export interface PayrollStudioDialogProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly nextCode: string;
  readonly payrollModeType: string;
  readonly employees: Employee[];
  readonly employeeId: string;
  readonly period: string;
  readonly baseSalary: string;
  readonly bonuses: string;
  readonly deductions: string;
  readonly extraHoursCount: string;
  readonly extraHourRate: string;
  readonly commissionValue: string;
  readonly specialBonusAmount: string;
  readonly previewBase: number;
  readonly previewBonuses: number;
  readonly previewDeductions: number;
  readonly previewNet: number;
  readonly onClose: () => void;
  readonly onSelectPayrollMode: (modeKey: string) => void;
  readonly onSyncExtras: (hours: string, rate: string, commission: string) => void;
  readonly onSpecialBonusChange: (amount: string) => void;
  readonly onSelectEmployee: (employeeId: string) => void;
  readonly onOpenEmployeeModal: () => void;
  readonly onPeriodChange: (val: string) => void;
  readonly onBaseSalaryChange: (val: string) => void;
  readonly onBonusesChange: (val: string) => void;
  readonly onDeductionsChange: (val: string) => void;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const PayrollStudioDialog: React.FC<PayrollStudioDialogProps> = ({
  open,
  busy,
  nextCode,
  payrollModeType,
  employees,
  employeeId,
  period,
  baseSalary,
  bonuses,
  deductions,
  extraHoursCount,
  extraHourRate,
  commissionValue,
  specialBonusAmount,
  previewBase,
  previewBonuses,
  previewDeductions,
  previewNet,
  onClose,
  onSelectPayrollMode,
  onSyncExtras,
  onSpecialBonusChange,
  onSelectEmployee,
  onOpenEmployeeModal,
  onPeriodChange,
  onBaseSalaryChange,
  onBonusesChange,
  onDeductionsChange,
  onSubmit,
}) => {
  return (
    <PkFullscreenDialog
      open={open}
      title="Estudio de Liquidación Salarial y Emisión de Colilla"
      subtitle="Selecciona la modalidad de liquidación del periodo, valida devengados y deducciones de ley, y dispersa el pago."
      badge={{ label: nextCode, tone: 'emerald' }}
      onClose={onClose}
      subheader={
        <PkTypeCards
          label="1. Modalidad de Liquidación Salarial"
          options={PAYROLL_TYPE_CARDS}
          value={payrollModeType}
          onChange={onSelectPayrollMode}
        />
      }
      footerLeft={
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <span className={`pk-badge ${previewNet >= 0 ? 'pk-badge-emerald' : 'pk-badge-rose'}`}>
            NETO A DISPERSAR: {formatCop(previewNet)}
          </span>
          <span style={{ fontSize: 12.5, color: '#64748b' }}>
            Devengado Bruto: {formatCop(previewBase + previewBonuses)} · Deducciones: -
            {formatCop(previewDeductions)}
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
            form="pk-payroll-studio-form"
            className="pk-btn pk-btn-primary"
            disabled={busy || previewNet < 0}
          >
            {busy ? 'Liquidando...' : '📑 Emitir y Dispersar Colilla'}
          </button>
        </>
      }
    >
      <PkDistributionStrip
        title="Simulación en Vivo de la Colilla Actual"
        segments={[
          {
            label: 'Salario Básico Periodo',
            value: Math.max(previewBase, 1),
            displayValue: formatCop(previewBase),
            color: '#0284c7',
          },
          {
            label: 'Auxilios / Extras / Bonos',
            value: Math.max(previewBonuses, 0),
            displayValue: formatCop(previewBonuses),
            color: '#8b5cf6',
          },
          {
            label: 'Deducciones Ley (Salud + Pensión)',
            value: Math.max(previewDeductions, 0),
            displayValue: formatCop(previewDeductions),
            color: '#f59e0b',
          },
          {
            label: 'Neto Final Colaborador',
            value: Math.max(previewNet, 0),
            displayValue: formatCop(previewNet),
            color: '#10b981',
          },
        ]}
      />

      <PayrollModeCalculators
        payrollModeType={payrollModeType}
        extraHoursCount={extraHoursCount}
        extraHourRate={extraHourRate}
        commissionValue={commissionValue}
        specialBonusAmount={specialBonusAmount}
        onSyncExtras={onSyncExtras}
        onSpecialBonusChange={onSpecialBonusChange}
      />

      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">2. Datos Oficiales del Desprendible de Pago</div>
          <div style={{ minWidth: 'min(100%, 260px)' }}>
            <PkProcessNodes
              compact
              steps={[
                { step: 1, label: '1. Novedades', status: 'done' },
                { step: 2, label: '2. Liquidación', status: previewNet >= 0 ? 'active' : 'error' },
                { step: 3, label: '3. Dispersión', status: 'pending' },
              ]}
            />
          </div>
        </div>
        <div className="pk-card-body">
          <form id="pk-payroll-studio-form" onSubmit={onSubmit} className="pk-form-grid">
            <PkAutoCodeInput label="Consecutivo Colilla" value={nextCode} />

            <PkSelect
              label="Colaborador *"
              items={employees}
              value={employeeId}
              onChange={onSelectEmployee}
              getValue={(emp) => emp.id}
              getLabel={(emp) => `${emp.code} — ${emp.name} (${emp.docNumber})`}
              emptyLabel="-- Seleccionar colaborador --"
              onCreateNew={onOpenEmployeeModal}
              createLabel="+ Vincular Colaborador"
              searchable
            />

            <div className="pk-field">
              <label>Periodo de Liquidación *</label>
              <input
                required
                value={period}
                onChange={(e) => onPeriodChange(e.target.value)}
                placeholder="Ej: 2026-11 — Q1 (1 al 15)"
              />
            </div>

            <div className="pk-field">
              <label>Salario Base Periodo ($) *</label>
              <input
                required
                type="number"
                min="1"
                step="any"
                value={baseSalary}
                onChange={(e) => onBaseSalaryChange(e.target.value)}
              />
            </div>

            <div className="pk-field">
              <label>Bonificaciones / Auxilios / Extras ($)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={bonuses}
                onChange={(e) => onBonusesChange(e.target.value)}
              />
            </div>

            <div className="pk-field">
              <label>Deducciones Salud / Pensión ($)</label>
              <input
                type="number"
                min="0"
                step="any"
                value={deductions}
                onChange={(e) => onDeductionsChange(e.target.value)}
              />
            </div>
          </form>
        </div>
      </div>
    </PkFullscreenDialog>
  );
};
