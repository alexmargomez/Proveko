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

export const ComandasReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.orderHistory.filter((h) => {
      if (!matchesDateRange(h.closedAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        (h.orderCode || '').toLowerCase().includes(q) ||
        (h.invoiceNumber || '').toLowerCase().includes(q) ||
        (h.tableName || '').toLowerCase().includes(q) ||
        (h.waiter || '').toLowerCase().includes(q) ||
        (h.customerName || '').toLowerCase().includes(q)
      );
    });
  }, [data.orderHistory, dateFrom, dateTo, search]);

  const activeOrders = data.diningTables.filter((t) => t.status !== 'Libre' && t.total > 0);
  const billedTotal = filteredHistory.reduce((s, h) => s + Number(h.total || 0), 0);
  const liveTotal = activeOrders.reduce((s, t) => s + Number(t.total || 0), 0);
  const avgTicket = filteredHistory.length > 0 ? Math.round(billedTotal / filteredHistory.length) : 0;

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte Gastronómico de Comandas y Atención',
    docPrefix: 'RPT-GAS',
    extraFields: {
      'Comandas Liquidadas': String(filteredHistory.length),
      'Ventas Facturadas Comandas': formatCop(billedTotal),
      'Ticket Promedio': formatCop(avgTicket),
      'Cuentas Abiertas en Salón': `${activeOrders.length} (${formatCop(liveTotal)})`,
    },
    rows: filteredHistory.map((h) => ({
      code: h.orderCode || h.id,
      description: `${h.tableName} · Mesero: ${h.waiter || 'Turno'} (${h.invoiceNumber})`,
      qty: 1,
      unitPrice: h.total,
      subtotal: h.total,
    })),
    grandTotal: billedTotal,
  });

  const exportCsv = () => {
    downloadCsvUtf8(
      `reporte_comandas_restaurante_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Fecha Cierre',
        'Comanda',
        'Canal',
        'Mesa / Orden',
        'Ambiente',
        'Mesero',
        'Cliente',
        'Factura POS',
        'Total COP',
      ],
      filteredHistory.map((h) => [
        formatDateTimeLabel(h.closedAt),
        h.orderCode,
        h.channel,
        h.tableName,
        h.zone,
        h.waiter,
        h.customerName || 'Salón',
        h.invoiceNumber,
        h.total,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Restaurante y Comandas"
        subtitle="Desempeño gastronómico en el tiempo: comandas facturadas, ventas por canal, productividad de meseros y cuentas en curso."
        extraActions={
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Comandas →"
          />
        }
      />

      <PkKpiRow
        items={[
          { label: 'Comandas Facturadas', value: String(filteredHistory.length), color: 'var(--pk-primary)' },
          { label: 'Facturación Gastronómica', value: formatCop(billedTotal), color: 'var(--pk-emerald)' },
          { label: 'Ticket Promedio', value: formatCop(avgTicket), color: 'var(--pk-navy)' },
          {
            label: 'En Curso Ahora',
            value: `${activeOrders.length} (${formatCop(liveTotal)})`,
            color: 'var(--pk-amber)',
          },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">
            Comandas Liquidadas en el Tiempo ({filteredHistory.length})
          </div>
          <ReportFilterToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar #comanda, FEVP, mesero o mesa..."
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Fecha Liquidación</th>
                  <th>Comanda</th>
                  <th>Canal</th>
                  <th>Mesa / Cliente</th>
                  <th>Mesero</th>
                  <th>Factura POS</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((h) => (
                  <tr key={h.id}>
                    <td>{formatDateTimeLabel(h.closedAt)}</td>
                    <td style={{ fontWeight: 800 }}>{h.orderCode || h.id}</td>
                    <td>
                      <span className="pk-badge pk-badge-blue">{h.channel || 'MESA'}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{h.tableName}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                        {h.customerName || h.zone}
                      </div>
                    </td>
                    <td>{h.waiter || 'Turno General'}</td>
                    <td>
                      <span className="pk-badge pk-badge-emerald">{h.invoiceNumber}</span>
                    </td>
                    <td style={{ fontWeight: 800 }}>{formatCop(h.total)}</td>
                  </tr>
                ))}
                {filteredHistory.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                      No se registran comandas liquidadas para los filtros aplicados.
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
