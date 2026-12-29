import React, { useMemo, useState } from 'react';
import { PkKpiRow, PkLiveHeader, downloadCsvUtf8, formatCop } from '@platform/ui-sdk';
import { buildSectionPrintPayload, matchesDateRange } from '../../domain/rules';
import { ReportFilterToolbar } from '../components/ReportFilterToolbar';
import { ReportSectionActions } from '../components/ReportSectionActions';
import type { CommonSectionProps } from '../components/sectionProps';

export const NominaReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.payrolls.filter((p) => {
      if (!matchesDateRange(p.createdAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        p.code.toLowerCase().includes(q) ||
        p.employeeName.toLowerCase().includes(q) ||
        p.period.toLowerCase().includes(q)
      );
    });
  }, [data.payrolls, dateFrom, dateTo, search]);

  const totalBase = filtered.reduce((s, p) => s + Number(p.baseSalary || 0), 0);
  const totalBonuses = filtered.reduce((s, p) => s + Number(p.bonuses || 0), 0);
  const totalDeductions = filtered.reduce((s, p) => s + Number(p.deductions || 0), 0);
  const totalNet = filtered.reduce((s, p) => s + Number(p.netPay || 0), 0);

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Nómina, Devengados y Desprendibles',
    docPrefix: 'RPT-NOM',
    extraFields: {
      'Colaboradores en Plantilla': String(data.employees.length),
      'Colillas Liquidadas': String(filtered.length),
      'Devengado + Bonificaciones': formatCop(totalBase + totalBonuses),
      'Deducciones Aplicadas': formatCop(totalDeductions),
      'Neto Total Dispersado': formatCop(totalNet),
    },
    rows: filtered.map((p) => ({
      code: p.code,
      description: `${p.employeeName} (${p.employeePosition}) — Periodo ${p.period}`,
      qty: 1,
      unitPrice: p.netPay,
      subtotal: p.netPay,
    })),
    grandTotal: totalNet,
  });

  const exportCsv = () => {
    downloadCsvUtf8(
      `reporte_nomina_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Colilla',
        'Fecha',
        'Periodo',
        'Empleado',
        'Documento',
        'Cargo',
        'Salario Base',
        'Bonificaciones',
        'Deducciones',
        'Neto Pagado COP',
      ],
      filtered.map((p) => [
        p.code,
        p.createdAt,
        p.period,
        p.employeeName,
        p.employeeDoc,
        p.employeePosition,
        p.baseSalary,
        p.bonuses,
        p.deductions,
        p.netPay,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Personal y Nómina"
        subtitle="Consolidado salarial de plantilla activa, devengados, auxilios, deducciones y neto pagado por periodo."
        extraActions={
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Nómina →"
          />
        }
      />

      <PkKpiRow
        items={[
          { label: 'Colaboradores Activos', value: String(data.employees.length), color: 'var(--pk-primary)' },
          { label: 'Neto Pagado Periodo', value: formatCop(totalNet), color: 'var(--pk-emerald)' },
          { label: 'Devengado + Auxilios', value: formatCop(totalBase + totalBonuses), color: 'var(--pk-navy)' },
          { label: 'Total Deducciones', value: formatCop(totalDeductions), color: 'var(--pk-rose)' },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">Desprendibles Liquidados ({filtered.length})</div>
          <ReportFilterToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar colilla, colaborador o periodo..."
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Colilla</th>
                  <th>Periodo</th>
                  <th>Colaborador / Cargo</th>
                  <th>Salario Base</th>
                  <th>Bonificaciones</th>
                  <th>Deducciones</th>
                  <th>Neto Pagado</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 800 }}>{p.code}</td>
                    <td>{p.period}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{p.employeeName}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                        {p.employeePosition}
                      </div>
                    </td>
                    <td>{formatCop(p.baseSalary)}</td>
                    <td>{formatCop(p.bonuses)}</td>
                    <td style={{ color: 'var(--pk-rose)' }}>{formatCop(p.deductions)}</td>
                    <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                      {formatCop(p.netPay)}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                      No hay liquidaciones de nómina para los filtros actuales.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
