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

export const TallerReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [subTab, setSubTab] = useState<'ordenes' | 'liquidaciones'>('ordenes');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.workOrders.filter((o) => {
      if (!matchesDateRange(o.createdAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        o.id.toLowerCase().includes(q) ||
        (o.plate || '').toLowerCase().includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.workerName || '').toLowerCase().includes(q)
      );
    });
  }, [data.workOrders, dateFrom, dateTo, search]);

  const totalEstimated = filteredOrders.reduce((s, o) => s + Number(o.totalEstimated || 0), 0);
  const completedCount = filteredOrders.filter(
    (o) => o.status === 'Listo' || o.status === 'Entregado'
  ).length;
  const totalTechPayout = data.settlements.reduce(
    (s, st) => s + Number(st.technicianPayout || 0),
    0
  );

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Taller y Órdenes de Servicio Automotriz',
    docPrefix: 'RPT-TAL',
    extraFields: {
      'Órdenes Registradas': String(filteredOrders.length),
      'Órdenes Listas / Entregadas': String(completedCount),
      'Valor Servicios Taller': formatCop(totalEstimated),
      'Comisiones Técnicos': formatCop(totalTechPayout),
    },
    rows: filteredOrders.map((o) => ({
      code: o.id,
      description: `${o.plate} (${o.vehicleBrand}) — ${o.serviceDesc}`,
      qty: 1,
      unitPrice: o.totalEstimated,
      subtotal: o.totalEstimated,
    })),
    grandTotal: totalEstimated,
  });

  const exportCsv = () => {
    downloadCsvUtf8(
      `reporte_taller_ordenes_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Orden',
        'Fecha',
        'Placa',
        'Vehículo',
        'Cliente',
        'Técnico',
        'Estado',
        'Servicio',
        'Valor Estimado COP',
      ],
      filteredOrders.map((o) => [
        o.id,
        o.createdAt,
        o.plate,
        o.vehicleBrand,
        o.customerName,
        o.workerName,
        o.status,
        o.serviceDesc,
        o.totalEstimated,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Taller y Órdenes de Servicio"
        subtitle="Órdenes automotrices por placa y etapa, productividad de técnicos y liquidaciones de mano de obra."
        pills={[
          { key: 'ordenes', label: 'Órdenes de Trabajo', count: data.workOrders.length },
          { key: 'liquidaciones', label: 'Liquidación Técnicos', count: data.settlements.length },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'ordenes' | 'liquidaciones')}
        extraActions={
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Taller →"
          />
        }
      />

      <PkKpiRow
        items={[
          { label: 'Órdenes de Servicio', value: String(filteredOrders.length), color: 'var(--pk-primary)' },
          { label: 'Valor Servicios', value: formatCop(totalEstimated), color: 'var(--pk-emerald)' },
          { label: 'Listas / Entregadas', value: String(completedCount), color: 'var(--pk-navy)' },
          { label: 'Pagado a Técnicos', value: formatCop(totalTechPayout), color: 'var(--pk-amber)' },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">
            {subTab === 'ordenes'
              ? `Órdenes Automotrices (${filteredOrders.length})`
              : `Liquidaciones de Mano de Obra (${data.settlements.length})`}
          </div>
          <ReportFilterToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar OT, placa, cliente o técnico..."
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            {subTab === 'ordenes' ? (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Orden</th>
                    <th>Fecha</th>
                    <th>Placa / Vehículo</th>
                    <th>Cliente</th>
                    <th>Técnico</th>
                    <th>Estado</th>
                    <th>Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOrders.map((o) => (
                    <tr key={o.id}>
                      <td style={{ fontWeight: 800 }}>{o.id}</td>
                      <td>{formatDateTimeLabel(o.createdAt)}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{o.plate}</div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{o.vehicleBrand}</div>
                      </td>
                      <td>{o.customerName}</td>
                      <td>{o.workerName || 'Por asignar'}</td>
                      <td>
                        <span className="pk-badge pk-badge-blue">{o.status}</span>
                      </td>
                      <td style={{ fontWeight: 800 }}>{formatCop(o.totalEstimated)}</td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No hay órdenes de trabajo para los filtros actuales.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Liquidación</th>
                    <th>Fecha</th>
                    <th>Técnico</th>
                    <th>Mano de Obra Bruta</th>
                    <th>% Comisión</th>
                    <th>Pago Técnico</th>
                    <th>Retención Taller</th>
                  </tr>
                </thead>
                <tbody>
                  {data.settlements.map((st) => (
                    <tr key={st.id}>
                      <td style={{ fontWeight: 800 }}>{st.id}</td>
                      <td>{st.date}</td>
                      <td>{st.workerName}</td>
                      <td>{formatCop(st.grossLabor)}</td>
                      <td>{st.commissionPct}%</td>
                      <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                        {formatCop(st.technicianPayout)}
                      </td>
                      <td>{formatCop(st.companyRetention)}</td>
                    </tr>
                  ))}
                  {data.settlements.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        Sin liquidaciones de técnicos registradas.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
