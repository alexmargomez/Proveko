import React from 'react';
import { PkTicketCard, formatCop } from '@platform/ui-sdk';
import type { Employee, NominaDisplayMode } from '../../domain/models';

export interface EmployeesSectionProps {
  readonly displayMode: NominaDisplayMode;
  readonly filteredEmployees: readonly Employee[];
  readonly payrollCountsByEmployee: ReadonlyMap<string, number>;
  readonly onOpenEmployeeModal: () => void;
  readonly onOpenStudioForEmployee: (employeeId: string) => void;
}

export const EmployeesSection: React.FC<EmployeesSectionProps> = ({
  displayMode,
  filteredEmployees,
  payrollCountsByEmployee,
  onOpenEmployeeModal,
  onOpenStudioForEmployee,
}) => {
  if (displayMode === 'board') {
    return (
      <div className="pk-cards-showcase">
        {filteredEmployees.map((emp) => {
          const empPayrollCount = payrollCountsByEmployee.get(emp.id) || 0;
          const halfEst = Math.round(emp.baseSalary / 2);
          return (
            <PkTicketCard
              key={emp.id}
              code={emp.code}
              channelBadge={{ label: emp.active ? 'Contrato Activo' : 'Inactivo', tone: 'emerald' }}
              title={emp.name}
              subtitle={emp.position}
              metaLine={`🪪 CC ${emp.docNumber} · 📞 ${emp.phone || 'Sin teléfono'}`}
              items={[
                { name: 'Asignación Mensual Base', amount: formatCop(emp.baseSalary) },
                { name: 'Base Quincenal Estimada', amount: formatCop(halfEst) },
                { name: 'Colillas Históricas', amount: `${empPayrollCount} periodos` },
              ]}
              totalLabel="SALARIO CONTRACTUAL"
              totalValue={formatCop(emp.baseSalary)}
              primaryAction={{
                label: '⚡ Liquidar Periodo en Estudio',
                tone: 'blue',
                onClick: () => onOpenStudioForEmployee(emp.id),
              }}
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">
          👥 Planta Activa de Colaboradores ({filteredEmployees.length})
        </div>
        <button
          type="button"
          className="pk-btn pk-btn-outline pk-btn-sm"
          onClick={onOpenEmployeeModal}
        >
          + Vincular Colaborador
        </button>
      </div>
      <div className="pk-card-body">
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Nombre Completo</th>
                <th>Documento</th>
                <th>Cargo Contractual</th>
                <th className="pk-num">Salario Mensual</th>
                <th>Teléfono</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((emp) => (
                <tr key={emp.id}>
                  <td>
                    <span className="pk-badge pk-badge-slate">{emp.code}</span>
                  </td>
                  <td style={{ fontWeight: 700 }}>{emp.name}</td>
                  <td>{emp.docNumber}</td>
                  <td>{emp.position}</td>
                  <td className="pk-num">{formatCop(emp.baseSalary)}</td>
                  <td>{emp.phone || '—'}</td>
                  <td>
                    <button
                      type="button"
                      className="pk-btn pk-btn-outline pk-btn-sm"
                      onClick={() => onOpenStudioForEmployee(emp.id)}
                    >
                      ⚡ Liquidar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
