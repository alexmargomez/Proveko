import React from 'react';
import {
  ModuleGate,
  PkDistributionStrip,
  PkKpiRow,
  PkLiveHeader,
  PkSimpleSelect,
  formatCop,
} from '@platform/ui-sdk';
import type { NominaRepository } from '../../domain/ports';
import { useNominaWorkspace } from '../hooks/useNominaWorkspace';
import { PayrollsSection } from '../components/PayrollsSection';
import { EmployeesSection } from '../components/EmployeesSection';
import { PayrollStudioDialog } from '../components/PayrollStudioDialog';
import { EmployeeModal } from '../components/EmployeeModal';

export interface NominaPageProps {
  readonly repository: NominaRepository;
}

export const NominaPage: React.FC<NominaPageProps> = ({ repository }) => {
  const ws = useNominaWorkspace(repository);

  return (
    <ModuleGate module="liquidacion_nomina">
      <div className="pk-stack">
        <PkLiveHeader
          title="Gestión Humana y Liquidación Salarial"
          liveLabel="Período activo"
          subtitle="Liquidación asistida de devengados, aportes de seguridad social, dispersión bancaria y desprendibles oficiales."
          pills={[
            { key: 'payrolls', label: '📑 Colillas Emitidas', count: ws.payrolls.length },
            { key: 'employees', label: '👥 Planta de Colaboradores', count: ws.employees.length },
          ]}
          activePill={ws.activePill}
          onPillChange={ws.setActivePill}
          displayMode={ws.displayMode}
          onDisplayModeChange={ws.setDisplayMode}
          boardLabel="🎛️ Tarjetas de Nómina"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Liquidar Nómina"
          onPrimaryAction={() => ws.setPayrollStudioOpen(true)}
          extraActions={
            <>
              <button
                type="button"
                className="pk-btn pk-btn-outline"
                onClick={() => ws.setEmpModalOpen(true)}
              >
                + Vincular Colaborador
              </button>
              <button type="button" className="pk-btn pk-btn-outline" onClick={ws.handleExportCsv}>
                📥 Exportar CSV
              </button>
            </>
          }
        />

        <PkKpiRow
          items={[
            { label: 'Colaboradores Activos', value: String(ws.employees.length), color: 'var(--pk-primary)' },
            { label: 'Colillas Emitidas', value: String(ws.payrolls.length), color: 'var(--pk-emerald)' },
            { label: 'Total Nómina Dispersada', value: formatCop(ws.totals.net), color: '#0f172a' },
            {
              label: 'Aportes Salud y Pensión Retenidos',
              value: formatCop(ws.totals.ded),
              color: 'var(--pk-amber)',
            },
          ]}
        />

        <PkDistributionStrip
          title="Estructura Salarial Acumulada: Devengado Ordinario + Auxilios/Extras vs Seguridad Social vs Neto Dispersado"
          segments={[
            {
              label: 'Salario Básico Ordinario',
              value: Math.max(ws.totals.base, 1),
              displayValue: formatCop(ws.totals.base),
              color: '#0284c7',
            },
            {
              label: 'Auxilios, Extras y Comisiones',
              value: Math.max(ws.totals.bonus, 0),
              displayValue: formatCop(ws.totals.bonus),
              color: '#8b5cf6',
            },
            {
              label: 'Aportes Salud / Pensión',
              value: Math.max(ws.totals.ded, 0),
              displayValue: formatCop(ws.totals.ded),
              color: '#f59e0b',
            },
            {
              label: 'Neto Dispersado al Talento',
              value: Math.max(ws.totals.net, 1),
              displayValue: formatCop(ws.totals.net),
              color: '#10b981',
            },
          ]}
        />

        <div className="pk-card">
          <div className="pk-datatable-toolbar" style={{ borderBottom: 'none' }}>
            <input
              className="pk-input pk-datatable-search"
              placeholder={
                ws.activePill === 'payrolls'
                  ? '🔎 Buscar colilla por consecutivo, colaborador, documento o periodo...'
                  : '🔎 Buscar colaborador por código, nombre, documento o cargo...'
              }
              value={ws.searchQuery}
              onChange={(e) => ws.setSearchQuery(e.target.value)}
            />
            {ws.activePill === 'payrolls' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ minWidth: 'min(100%, 270px)' }}>
                  <PkSimpleSelect
                    ariaLabel="Filtrar por colaborador"
                    value={ws.employeeFilter}
                    onChange={ws.setEmployeeFilter}
                    allowClear
                    placeholder="Todos los colaboradores"
                    options={[
                      { value: '', label: 'Todos los colaboradores' },
                      ...ws.employees.map((emp) => ({
                        value: emp.id,
                        label: `${emp.code} — ${emp.name}`,
                        sublabel: emp.position,
                      })),
                    ]}
                  />
                </div>
                <span className="pk-badge pk-badge-slate">{ws.filteredPayrolls.length} colillas</span>
              </div>
            ) : (
              <span className="pk-badge pk-badge-slate">{ws.filteredEmployees.length} colaboradores</span>
            )}
          </div>
        </div>

        {ws.activePill === 'payrolls' ? (
          <PayrollsSection
            displayMode={ws.displayMode}
            totalPayrollsCount={ws.payrolls.length}
            filteredPayrolls={ws.filteredPayrolls}
          />
        ) : (
          <EmployeesSection
            displayMode={ws.displayMode}
            filteredEmployees={ws.filteredEmployees}
            payrollCountsByEmployee={ws.payrollCountsByEmployee}
            onOpenEmployeeModal={() => ws.setEmpModalOpen(true)}
            onOpenStudioForEmployee={ws.handleOpenStudioForEmployee}
          />
        )}
      </div>

      <PayrollStudioDialog
        open={ws.payrollStudioOpen}
        busy={ws.busy}
        nextCode={ws.nextCode}
        payrollModeType={ws.payrollModeType}
        employees={ws.employees}
        employeeId={ws.employeeId}
        period={ws.period}
        baseSalary={ws.baseSalary}
        bonuses={ws.bonuses}
        deductions={ws.deductions}
        extraHoursCount={ws.extraHoursCount}
        extraHourRate={ws.extraHourRate}
        commissionValue={ws.commissionValue}
        specialBonusAmount={ws.specialBonusAmount}
        previewBase={ws.previewBase}
        previewBonuses={ws.previewBonuses}
        previewDeductions={ws.previewDeductions}
        previewNet={ws.previewNet}
        onClose={() => ws.setPayrollStudioOpen(false)}
        onSelectPayrollMode={ws.handleSelectPayrollMode}
        onSyncExtras={ws.syncExtrasCalculator}
        onSpecialBonusChange={ws.handleSpecialBonusChange}
        onSelectEmployee={ws.handleSelectEmployee}
        onOpenEmployeeModal={() => ws.setEmpModalOpen(true)}
        onPeriodChange={ws.setPeriod}
        onBaseSalaryChange={ws.handleBaseSalaryChange}
        onBonusesChange={ws.setBonuses}
        onDeductionsChange={ws.setDeductions}
        onSubmit={ws.handleCreatePayroll}
      />

      <EmployeeModal
        open={ws.empModalOpen}
        busy={ws.busy}
        nextEmployeeCode={ws.nextEmployeeCode}
        name={ws.empName}
        docNumber={ws.empDoc}
        position={ws.empPosition}
        baseSalary={ws.empSalary}
        phone={ws.empPhone}
        onNameChange={ws.setEmpName}
        onDocChange={ws.setEmpDoc}
        onPositionChange={ws.setEmpPosition}
        onSalaryChange={ws.setEmpSalary}
        onPhoneChange={ws.setEmpPhone}
        onClose={() => ws.setEmpModalOpen(false)}
        onSubmit={ws.handleCreateEmployee}
      />
    </ModuleGate>
  );
};
