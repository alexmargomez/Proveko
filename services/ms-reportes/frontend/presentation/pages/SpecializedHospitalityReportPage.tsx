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

export const HoteleriaReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const filteredStays = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.stayHistory.filter((s) => {
      if (!matchesDateRange(s.checkOutAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        (s.checkInCode || '').toLowerCase().includes(q) ||
        (s.invoiceNumber || '').toLowerCase().includes(q) ||
        (s.roomNumber || '').toLowerCase().includes(q) ||
        (s.guestName || '').toLowerCase().includes(q)
      );
    });
  }, [data.stayHistory, dateFrom, dateTo, search]);

  const occupiedCount = data.hotelRooms.filter((r) => r.status === 'Ocupada').length;
  const occupancyPct =
    data.hotelRooms.length > 0 ? Math.round((occupiedCount / data.hotelRooms.length) * 100) : 0;
  const totalRevenue = filteredStays.reduce((s, r) => s + Number(r.grandTotal || 0), 0);
  const totalNights = filteredStays.reduce((s, r) => s + Math.max(1, r.nights || 1), 0);

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Ocupación Hotelera y Check-Outs',
    docPrefix: 'RPT-HOT',
    extraFields: {
      'Ocupación Actual': `${occupiedCount} / ${data.hotelRooms.length} (${occupancyPct}%)`,
      'Check-Outs Liquidados': String(filteredStays.length),
      'Noches Vendidas': String(totalNights),
      'Facturación Alojamiento + Extras': formatCop(totalRevenue),
    },
    rows: filteredStays.map((s) => ({
      code: s.checkInCode || s.id,
      description: `${s.roomNumber} — ${s.guestName} (${s.invoiceNumber})`,
      qty: s.nights,
      unitPrice: Math.round(s.grandTotal / Math.max(1, s.nights)),
      subtotal: s.grandTotal,
    })),
    grandTotal: totalRevenue,
  });

  const exportCsv = () => {
    downloadCsvUtf8(
      `reporte_hoteleria_estadias_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Check-Out',
        'Ingreso',
        'Folio',
        'Habitación',
        'Huésped',
        'Documento',
        'Noches',
        'Alojamiento',
        'Extras',
        'Total',
        'Factura POS',
      ],
      filteredStays.map((s) => [
        formatDateTimeLabel(s.checkOutAt),
        s.checkInDate,
        s.checkInCode,
        s.roomNumber,
        s.guestName,
        s.guestDoc,
        s.nights,
        s.lodgingTotal,
        s.extrasTotal,
        s.grandTotal,
        s.invoiceNumber,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Hotelería y Estadías"
        subtitle="Indicadores de ocupación hotelera, noches alojadas, consumos a la habitación e historial de Check-Outs facturados."
        extraActions={
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Hotelería →"
          />
        }
      />

      <PkKpiRow
        items={[
          {
            label: 'Ocupación en Vivo',
            value: `${occupiedCount} / ${data.hotelRooms.length} (${occupancyPct}%)`,
            color: 'var(--pk-primary)',
          },
          { label: 'Ingresos Check-Out', value: formatCop(totalRevenue), color: 'var(--pk-emerald)' },
          { label: 'Estadías Liquidadas', value: String(filteredStays.length), color: 'var(--pk-navy)' },
          { label: 'Noches Facturadas', value: String(totalNights), color: 'var(--pk-amber)' },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">
            Estadías y Check-Outs Liquidados ({filteredStays.length})
          </div>
          <ReportFilterToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar folio, huésped, habitación o factura..."
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Fecha Check-Out</th>
                  <th>Folio</th>
                  <th>Habitación</th>
                  <th>Huésped</th>
                  <th>Noches</th>
                  <th>Extras</th>
                  <th>Factura</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredStays.map((s) => (
                  <tr key={s.id}>
                    <td>{formatDateTimeLabel(s.checkOutAt)}</td>
                    <td style={{ fontWeight: 800 }}>{s.checkInCode}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{s.roomNumber}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{s.roomType}</div>
                    </td>
                    <td>{s.guestName}</td>
                    <td>{s.nights}</td>
                    <td>{formatCop(s.extrasTotal)}</td>
                    <td>
                      <span className="pk-badge pk-badge-emerald">{s.invoiceNumber}</span>
                    </td>
                    <td style={{ fontWeight: 800 }}>{formatCop(s.grandTotal)}</td>
                  </tr>
                ))}
                {filteredStays.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                      No hay estadías finalizadas para los filtros seleccionados.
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
