import React, { useMemo, useState } from 'react';
import { PkKpiRow, PkLiveHeader, downloadCsvUtf8 } from '@platform/ui-sdk';
import {
  buildSectionPrintPayload,
  formatDateTimeLabel,
  matchesDateRange,
} from '../../domain/rules';
import { ReportFilterToolbar } from '../components/ReportFilterToolbar';
import { ReportSectionActions } from '../components/ReportSectionActions';
import type { CommonSectionProps } from '../components/sectionProps';

export const AgendaReportSection: React.FC<CommonSectionProps> = ({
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
    return data.appointments.filter((a) => {
      if (!matchesDateRange(a.dateTime, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        a.code.toLowerCase().includes(q) ||
        a.customerName.toLowerCase().includes(q) ||
        a.resourceName.toLowerCase().includes(q) ||
        a.serviceName.toLowerCase().includes(q)
      );
    });
  }, [data.appointments, dateFrom, dateTo, search]);

  const attended = filtered.filter(
    (a) =>
      a.status.toLowerCase().includes('atendid') ||
      a.status.toLowerCase().includes('cumplid') ||
      a.status.toLowerCase().includes('confirmad')
  ).length;

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Agenda, Citas y Atención de Reservas',
    docPrefix: 'RPT-AGE',
    extraFields: {
      'Total Citas Programadas': String(filtered.length),
      'Confirmadas / Atendidas': String(attended),
      'Pendientes por Atender': String(Math.max(0, filtered.length - attended)),
    },
    rows: filtered.map((a) => ({
      code: a.code,
      description: `${a.dateTime} — ${a.customerName} (${a.resourceName} · ${a.serviceName})`,
      qty: 1,
      unitPrice: 0,
      subtotal: 0,
    })),
    grandTotal: 0,
    notes: `Consolidado de programación y asistencia: ${filtered.length} citas registradas.`,
  });

  const exportCsv = () => {
    downloadCsvUtf8(
      `reporte_agenda_citas_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Código',
        'Fecha y Hora',
        'Cliente',
        'Documento',
        'Profesional / Recurso',
        'Especialidad',
        'Servicio',
        'Estado',
      ],
      filtered.map((a) => [
        a.code,
        a.dateTime,
        a.customerName,
        a.customerNit,
        a.resourceName,
        a.resourceSpecialty,
        a.serviceName,
        a.status,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Agenda y Reservas"
        subtitle="Control de programación de citas, cumplimiento de asistencia y distribución por profesional o recurso."
        extraActions={
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Agenda →"
          />
        }
      />

      <PkKpiRow
        items={[
          { label: 'Citas en Periodo', value: String(filtered.length), color: 'var(--pk-primary)' },
          { label: 'Confirmadas / Atendidas', value: String(attended), color: 'var(--pk-emerald)' },
          {
            label: 'En Programación',
            value: String(Math.max(0, filtered.length - attended)),
            color: 'var(--pk-amber)',
          },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">Listado de Citas y Reservas ({filtered.length})</div>
          <ReportFilterToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar cita, cliente, profesional o servicio..."
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Fecha / Hora</th>
                  <th>Cliente</th>
                  <th>Profesional / Recurso</th>
                  <th>Servicio</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 800 }}>{a.code}</td>
                    <td>{formatDateTimeLabel(a.dateTime)}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{a.customerName}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{a.customerNit}</div>
                    </td>
                    <td>
                      <div>{a.resourceName}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                        {a.resourceSpecialty}
                      </div>
                    </td>
                    <td>{a.serviceName}</td>
                    <td>
                      <span className="pk-badge pk-badge-blue">{a.status}</span>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                      No hay citas registradas para los filtros seleccionados.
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
