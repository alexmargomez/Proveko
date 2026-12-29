import React, { useState } from 'react';
import { PkSimpleSelect } from '@platform/ui-sdk';
import type {
  PucAccount,
  RemoteEmployee,
  SaveWorkingPaperInput,
  UgppAuditInput,
  UgppAuditResult,
  UgppEmployeeRowInput,
} from '../../domain/models';
import { makeUgppRow } from '../../domain/rules';
import { UgppResultCard } from './UgppResultCard';

interface UgppAuditTabProps {
  todayYM: string;
  defaultSmmlv: number;
  employees: RemoteEmployee[];
  accounts: PucAccount[];
  busy: boolean;
  onRunUgppAudit: (payload: UgppAuditInput) => Promise<UgppAuditResult>;
  onPostSuggestedPayrollVoucher: (result: UgppAuditResult, accounts: PucAccount[]) => Promise<void>;
  onSaveWorkingPaper: (payload: SaveWorkingPaperInput) => Promise<void>;
}

export const UgppAuditTab: React.FC<UgppAuditTabProps> = ({
  todayYM,
  defaultSmmlv,
  employees,
  accounts,
  busy,
  onRunUgppAudit,
  onPostSuggestedPayrollVoucher,
  onSaveWorkingPaper,
}) => {
  const [periodYm, setPeriodYm] = useState(todayYM);
  const [smmlv, setSmmlv] = useState(String(defaultSmmlv || 1423500));
  const [workingHoursLaw, setWorkingHoursLaw] = useState('210');
  const [applyArt114Exon, setApplyArt114Exon] = useState(true);
  const [ugppRows, setUgppRows] = useState<UgppEmployeeRowInput[]>(() => [
    makeUgppRow('Analista Senior Operaciones', '1020456789', '2800000', '200000', '2400000'),
    makeUgppRow('Coordinador Administrativo', '79845123', '3500000', '0', '1000000'),
  ]);
  const [ugppResult, setUgppResult] = useState<UgppAuditResult | null>(null);

  const handleImportFromNomina = () => {
    const activeEmps = employees.filter((e) => e.active !== false);
    if (activeEmps.length === 0) return;
    setUgppRows(
      activeEmps.map((emp) =>
        makeUgppRow(emp.name, emp.docNumber, String(Math.round(emp.baseSalary || defaultSmmlv)), '0', '0')
      )
    );
  };

  const handleUpdateRow = (
    rowId: string,
    field: keyof Omit<UgppEmployeeRowInput, 'rowId'>,
    val: string
  ) => {
    setUgppRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, [field]: val } : r)));
  };

  const handleExecuteUgpp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onRunUgppAudit({
      periodYm,
      smmlv: Number(smmlv || defaultSmmlv || 1423500),
      applyArt114Exon,
      workingHoursLaw: Number(workingHoursLaw || 210),
      employees: ugppRows.map((r) => ({
        employeeName: r.employeeName.trim() || 'Colaborador',
        docNumber: r.docNumber.trim() || '000000',
        baseSalary: Number(r.baseSalary || 0),
        salaryExtras: Number(r.salaryExtras || 0),
        nonSalaryPay: Number(r.nonSalaryPay || 0),
      })),
    });
    setUgppResult(res);
  };

  return (
    <div className="pk-stack">
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">
            🛡️ Simulador y Auditor Forense UGPP — Ley 1393 Art. 30 (Tope 40% No Salarial)
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {employees.length > 0 && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={handleImportFromNomina}>
                👔 Importar Empleados de Nómina ({employees.length})
              </button>
            )}
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={() => setUgppRows((prev) => [...prev, makeUgppRow()])}
            >
              + Agregar Fila
            </button>
          </div>
        </div>
        <div className="pk-card-body">
          <form onSubmit={handleExecuteUgpp} className="pk-stack">
            <div className="pk-form-grid cols-4">
              <div className="pk-field">
                <label>Periodo Nómina (AAAA-MM)</label>
                <input type="month" value={periodYm} onChange={(e) => setPeriodYm(e.target.value)} />
              </div>
              <div className="pk-field">
                <label>SMMLV Vigente (COP)</label>
                <input type="number" min="1" value={smmlv} onChange={(e) => setSmmlv(e.target.value)} />
              </div>
              <PkSimpleSelect
                label="Jornada Mensual Ley 2101"
                value={workingHoursLaw}
                onChange={setWorkingHoursLaw}
                options={[
                  { value: '220', label: '220 horas/mes (44h semanales)' },
                  { value: '210', label: '210 horas/mes (42h semanales)' },
                  { value: '230', label: '230 horas/mes (46h semanales)' },
                ]}
              />
              <div className="pk-field" style={{ justifyContent: 'flex-end' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={applyArt114Exon}
                    onChange={(e) => setApplyArt114Exon(e.target.checked)}
                  />
                  <span>Exoneración Art. 114-1 E.T. (&lt; 10 SMMLV)</span>
                </label>
              </div>
            </div>

            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Colaborador</th>
                    <th>Documento</th>
                    <th>Salario Básico</th>
                    <th>Extras / Comisiones</th>
                    <th>Pagos No Salariales</th>
                    <th>Quitar</th>
                  </tr>
                </thead>
                <tbody>
                  {ugppRows.map((row) => (
                    <tr key={row.rowId}>
                      <td>
                        <input className="pk-input" value={row.employeeName} onChange={(e) => handleUpdateRow(row.rowId, 'employeeName', e.target.value)} placeholder="Nombre completo" />
                      </td>
                      <td>
                        <input className="pk-input" value={row.docNumber} onChange={(e) => handleUpdateRow(row.rowId, 'docNumber', e.target.value)} placeholder="CC / NIT" />
                      </td>
                      <td>
                        <input type="number" min="0" className="pk-input" value={row.baseSalary} onChange={(e) => handleUpdateRow(row.rowId, 'baseSalary', e.target.value)} />
                      </td>
                      <td>
                        <input type="number" min="0" className="pk-input" value={row.salaryExtras} onChange={(e) => handleUpdateRow(row.rowId, 'salaryExtras', e.target.value)} />
                      </td>
                      <td>
                        <input type="number" min="0" className="pk-input" value={row.nonSalaryPay} onChange={(e) => handleUpdateRow(row.rowId, 'nonSalaryPay', e.target.value)} />
                      </td>
                      <td>
                        <button
                          type="button"
                          className="pk-btn pk-btn-outline pk-btn-sm"
                          disabled={ugppRows.length <= 1}
                          onClick={() => setUgppRows((prev) => prev.filter((r) => r.rowId !== row.rowId))}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
                🛡️ Ejecutar Auditoría Forense UGPP
              </button>
            </div>
          </form>
        </div>
      </div>

      {ugppResult && (
        <UgppResultCard
          periodYm={periodYm}
          ugppResult={ugppResult}
          accounts={accounts}
          busy={busy}
          onPostSuggestedPayrollVoucher={onPostSuggestedPayrollVoucher}
          onSaveWorkingPaper={onSaveWorkingPaper}
        />
      )}
    </div>
  );
};
