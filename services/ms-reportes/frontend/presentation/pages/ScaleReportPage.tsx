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

export const BasculaReportSection: React.FC<CommonSectionProps> = ({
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
    return data.scaleTickets.filter((t) => {
      if (!matchesDateRange(t.date, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        (t.plate || '').toLowerCase().includes(q) ||
        (t.driverName || '').toLowerCase().includes(q) ||
        (t.cargoDesc || '').toLowerCase().includes(q)
      );
    });
  }, [data.scaleTickets, dateFrom, dateTo, search]);

  const totalGrossKg = filtered.reduce((s, t) => s + Number(t.grossKg || 0), 0);
  const totalTareKg = filtered.reduce((s, t) => s + Number(t.tareKg || 0), 0);
  const totalNetKg = filtered.reduce((s, t) => s + Number(t.netKg || 0), 0);

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Báscula Camionera y Tonelaje Neto',
    docPrefix: 'RPT-BAS',
    extraFields: {
      'Tiquetes Emitidos': String(filtered.length),
      'Peso Bruto Acumulado': `${totalGrossKg.toLocaleString('es-CO')} kg`,
      'Peso Tara Acumulado': `${totalTareKg.toLocaleString('es-CO')} kg`,
      'Peso Neto Consolidado': `${totalNetKg.toLocaleString('es-CO')} kg (${(totalNetKg / 1000).toFixed(2)} t)`,
    },
    rows: filtered.map((t) => ({
      code: t.id,
      description: `Placa ${t.plate} · ${t.cargoDesc} (${t.netKg.toLocaleString('es-CO')} kg netos)`,
      qty: t.netKg,
      unitPrice: 1,
      subtotal: t.netKg,
    })),
    grandTotal: totalNetKg,
    notes: `Consolidado oficial de pesaje industrial: ${totalNetKg.toLocaleString('es-CO')} kg netos.`,
  });

  const exportCsv = () => {
    downloadCsvUtf8(
      `reporte_bascula_pesajes_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Tiquete',
        'Fecha',
        'Placa',
        'Conductor',
        'Transportadora',
        'Carga / Ruta',
        'Bruto Kg',
        'Tara Kg',
        'Neto Kg',
        'Estado',
      ],
      filtered.map((t) => [
        t.id,
        t.date,
        t.plate,
        t.driverName,
        t.carrierName,
        t.cargoDesc,
        t.grossKg,
        t.tareKg,
        t.netKg,
        t.status,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Báscula y Pesajes"
        subtitle="Consolidado de tiquetes de pesaje industrial, destare bruto/tara y tonelaje neto movilizado."
        extraActions={
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Báscula →"
          />
        }
      />

      <PkKpiRow
        items={[
          { label: 'Tiquetes de Pesaje', value: String(filtered.length), color: 'var(--pk-primary)' },
          {
            label: 'Peso Neto Total',
            value: `${(totalNetKg / 1000).toFixed(2)} ton`,
            color: 'var(--pk-emerald)',
          },
          {
            label: 'Peso Bruto Total',
            value: `${totalGrossKg.toLocaleString('es-CO')} kg`,
            color: 'var(--pk-navy)',
          },
          {
            label: 'Tara Acumulada',
            value: `${totalTareKg.toLocaleString('es-CO')} kg`,
            color: 'var(--pk-amber)',
          },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">Registro de Pesajes ({filtered.length})</div>
          <ReportFilterToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar tiquete, placa, conductor o carga..."
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Tiquete</th>
                  <th>Fecha</th>
                  <th>Placa / Conductor</th>
                  <th>Carga / Ruta</th>
                  <th>Bruto (kg)</th>
                  <th>Tara (kg)</th>
                  <th>Neto (kg)</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 800 }}>{t.id}</td>
                    <td>{formatDateTimeLabel(t.date)}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{t.plate}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{t.driverName}</div>
                    </td>
                    <td>{t.cargoDesc}</td>
                    <td>{t.grossKg.toLocaleString('es-CO')}</td>
                    <td>{t.tareKg.toLocaleString('es-CO')}</td>
                    <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                      {t.netKg.toLocaleString('es-CO')} kg
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                      No hay tiquetes de báscula para los filtros seleccionados.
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
