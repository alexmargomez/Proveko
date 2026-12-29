import React, { useMemo, useState } from 'react';
import { PkKpiRow, PkLiveHeader, downloadCsvUtf8, formatCop } from '@platform/ui-sdk';
import {
  buildSectionPrintPayload,
  formatDateTimeLabel,
  matchesDateRange,
} from '../../domain/rules';
import { ReportFilterToolbar } from '../components/ReportFilterToolbar';
import { ReportSectionActions } from '../components/ReportSectionActions';
import type { CommonSectionProps } from '../components/sectionProps';

export const TaquillaReportSection: React.FC<CommonSectionProps> = ({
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
    return data.tickets.filter((t) => {
      if (!matchesDateRange(t.createdAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        t.code.toLowerCase().includes(q) ||
        t.eventName.toLowerCase().includes(q) ||
        t.customerName.toLowerCase().includes(q) ||
        t.zone.toLowerCase().includes(q)
      );
    });
  }, [data.tickets, dateFrom, dateTo, search]);

  const totalRevenue = filtered.reduce((s, t) => s + Number(t.total || 0), 0);
  const totalSeatsSold = filtered.reduce((s, t) => s + Number(t.qty || 0), 0);

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Taquilla, Eventos y Boletería',
    docPrefix: 'RPT-TAQ',
    extraFields: {
      'Eventos Activos': String(data.ticketingEvents.length),
      'Tiquetes Emitidos': String(filtered.length),
      'Entradas Vendidas': String(totalSeatsSold),
      'Recaudo Taquilla': formatCop(totalRevenue),
    },
    rows: filtered.map((t) => ({
      code: t.code,
      description: `${t.eventName} (${t.zone}) — ${t.customerName}`,
      qty: t.qty,
      unitPrice: t.unitPrice,
      subtotal: t.total,
    })),
    grandTotal: totalRevenue,
  });

  const exportCsv = () => {
    downloadCsvUtf8(
      `reporte_taquilla_boletas_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Boleta',
        'Fecha',
        'Evento',
        'Localidad',
        'Comprador',
        'Cantidad',
        'Vr. Unitario',
        'Medio Pago',
        'Total COP',
      ],
      filtered.map((t) => [
        t.code,
        t.createdAt,
        t.eventName,
        t.zone,
        t.customerName,
        t.qty,
        t.unitPrice,
        t.paymentMethod,
        t.total,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Taquilla y Boletería"
        subtitle="Boletas vendidas por evento y localidad, control de aforo ocupado y recaudo en taquilla."
        extraActions={
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Taquilla →"
          />
        }
      />

      <PkKpiRow
        items={[
          { label: 'Recaudo en Taquilla', value: formatCop(totalRevenue), color: 'var(--pk-emerald)' },
          { label: 'Entradas Vendidas', value: String(totalSeatsSold), color: 'var(--pk-primary)' },
          { label: 'Tiquetes Emitidos', value: String(filtered.length), color: 'var(--pk-navy)' },
          {
            label: 'Eventos Configurados',
            value: String(data.ticketingEvents.length),
            color: 'var(--pk-amber)',
          },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">Expendio de Boletas ({filtered.length})</div>
          <ReportFilterToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar boleta, evento, localidad o comprador..."
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Boleta</th>
                  <th>Fecha</th>
                  <th>Evento / Localidad</th>
                  <th>Comprador</th>
                  <th>Entradas</th>
                  <th>Medio Pago</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 800 }}>{t.code}</td>
                    <td>{formatDateTimeLabel(t.createdAt)}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{t.eventName}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{t.zone}</div>
                    </td>
                    <td>{t.customerName}</td>
                    <td>{t.qty}</td>
                    <td>{t.paymentMethod}</td>
                    <td style={{ fontWeight: 800 }}>{formatCop(t.total)}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                      No hay boletas vendidas en el rango seleccionado.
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
