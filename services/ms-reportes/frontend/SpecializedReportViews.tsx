import React, { useMemo, useState } from 'react';
import {
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import {
  AllModulesDataset,
  buildSectionPrintPayload,
  formatDateTimeLabel,
  matchesDateRange,
} from './reportesTypes';

interface CommonSectionProps {
  data: AllModulesDataset;
  canExportCsv: boolean;
  onRefresh: () => void;
  onOpenModule: () => void;
}

const CompactDateSearch: React.FC<{
  dateFrom: string;
  dateTo: string;
  onDateFrom: (v: string) => void;
  onDateTo: (v: string) => void;
  search: string;
  onSearch: (v: string) => void;
  placeholder: string;
}> = ({ dateFrom, dateTo, onDateFrom, onDateTo, search, onSearch, placeholder }) => (
  <div className="pk-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
    <input
      type="date"
      className="pk-input"
      style={{ width: 145, minHeight: 36 }}
      aria-label="Desde fecha"
      value={dateFrom}
      onChange={(e) => onDateFrom(e.target.value)}
    />
    <input
      type="date"
      className="pk-input"
      style={{ width: 145, minHeight: 36 }}
      aria-label="Hasta fecha"
      value={dateTo}
      onChange={(e) => onDateTo(e.target.value)}
    />
    {(dateFrom || dateTo) && (
      <button
        type="button"
        className="pk-btn pk-btn-ghost pk-btn-sm"
        onClick={() => {
          onDateFrom('');
          onDateTo('');
        }}
      >
        Limpiar fechas
      </button>
    )}
    <input
      className="pk-input"
      style={{ minWidth: 'min(100%, 225px)', minHeight: 36 }}
      placeholder={placeholder}
      value={search}
      onChange={(e) => onSearch(e.target.value)}
    />
  </div>
);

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
      ['Orden', 'Fecha', 'Placa', 'Vehículo', 'Cliente', 'Técnico', 'Estado', 'Servicio', 'Valor Estimado COP'],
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
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Taller →
            </button>
          </div>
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
          <CompactDateSearch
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
      ['Tiquete', 'Fecha', 'Placa', 'Conductor', 'Transportadora', 'Carga / Ruta', 'Bruto Kg', 'Tara Kg', 'Neto Kg', 'Estado'],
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
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Báscula →
            </button>
          </div>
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
          <CompactDateSearch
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
      ['Código', 'Fecha y Hora', 'Cliente', 'Documento', 'Profesional / Recurso', 'Especialidad', 'Servicio', 'Estado'],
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
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Agenda →
            </button>
          </div>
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
          <CompactDateSearch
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
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{a.resourceSpecialty}</div>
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
      ['Boleta', 'Fecha', 'Evento', 'Localidad', 'Comprador', 'Cantidad', 'Vr. Unitario', 'Medio Pago', 'Total COP'],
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
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Taquilla →
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Recaudo en Taquilla', value: formatCop(totalRevenue), color: 'var(--pk-emerald)' },
          { label: 'Entradas Vendidas', value: String(totalSeatsSold), color: 'var(--pk-primary)' },
          { label: 'Tiquetes Emitidos', value: String(filtered.length), color: 'var(--pk-navy)' },
          { label: 'Eventos Configurados', value: String(data.ticketingEvents.length), color: 'var(--pk-amber)' },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">Expendio de Boletas ({filtered.length})</div>
          <CompactDateSearch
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
      ['Colilla', 'Fecha', 'Periodo', 'Empleado', 'Documento', 'Cargo', 'Salario Base', 'Bonificaciones', 'Deducciones', 'Neto Pagado COP'],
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
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Nómina →
            </button>
          </div>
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
          <CompactDateSearch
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
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{p.employeePosition}</div>
                    </td>
                    <td>{formatCop(p.baseSalary)}</td>
                    <td>{formatCop(p.bonuses)}</td>
                    <td style={{ color: 'var(--pk-rose)' }}>{formatCop(p.deductions)}</td>
                    <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>{formatCop(p.netPay)}</td>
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

export const ContabilidadReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [subTab, setSubTab] = useState<'libro' | 'balances'>('libro');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const filteredVouchers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.vouchers.filter((v) => {
      if (!matchesDateRange(v.createdAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        v.code.toLowerCase().includes(q) ||
        v.concept.toLowerCase().includes(q) ||
        v.thirdPartyName.toLowerCase().includes(q) ||
        v.debitAccountCode.toLowerCase().includes(q) ||
        v.creditAccountCode.toLowerCase().includes(q)
      );
    });
  }, [data.vouchers, dateFrom, dateTo, search]);

  const totalMoved = filteredVouchers.reduce((s, v) => s + Number(v.amount || 0), 0);

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte Contable PUC — Libro Diario y Partida Doble',
    docPrefix: 'RPT-PUC',
    extraFields: {
      'Comprobantes Asentados': String(filteredVouchers.length),
      'Cuentas PUC con Movimiento': String(data.accountBalances.length),
      'Suma Débitos': formatCop(totalMoved),
      'Suma Créditos': formatCop(totalMoved),
    },
    rows: filteredVouchers.map((v) => ({
      code: v.code,
      description: `${v.concept} [DB ${v.debitAccountCode} / CR ${v.creditAccountCode}]`,
      qty: 1,
      unitPrice: v.amount,
      subtotal: v.amount,
    })),
    grandTotal: totalMoved,
  });

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (subTab === 'balances') {
      downloadCsvUtf8(
        `reporte_balance_prueba_puc_${stamp}.csv`,
        ['Cuenta PUC', 'Nombre Cuenta', 'Categoría', 'Total Débitos', 'Total Créditos', 'Saldo Neto'],
        data.accountBalances.map((b) => [
          b.code,
          b.name,
          b.category,
          b.totalDebits,
          b.totalCredits,
          b.netBalance,
        ])
      );
      return;
    }
    downloadCsvUtf8(
      `reporte_libro_diario_puc_${stamp}.csv`,
      ['Comprobante', 'Fecha', 'Cuenta Débito', 'Cuenta Crédito', 'Tercero', 'NIT', 'Concepto', 'Valor COP'],
      filteredVouchers.map((v) => [
        v.code,
        v.createdAt,
        `${v.debitAccountCode} ${v.debitAccountName}`,
        `${v.creditAccountCode} ${v.creditAccountName}`,
        v.thirdPartyName,
        v.thirdPartyNit,
        v.concept,
        v.amount,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte Contable y Balance PUC"
        subtitle="Libro diario de comprobantes en partida doble y balance de prueba acumulado por cuenta PUC."
        pills={[
          { key: 'libro', label: 'Libro Diario (Comprobantes)', count: data.vouchers.length },
          { key: 'balances', label: 'Balance de Prueba PUC', count: data.accountBalances.length },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'libro' | 'balances')}
        extraActions={
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Contabilidad →
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Asientos Contables', value: String(filteredVouchers.length), color: 'var(--pk-primary)' },
          { label: 'Sumas Débito', value: formatCop(totalMoved), color: 'var(--pk-emerald)' },
          { label: 'Sumas Crédito', value: formatCop(totalMoved), color: 'var(--pk-navy)' },
          { label: 'Cuentas PUC Activas', value: String(data.accountBalances.length), color: 'var(--pk-amber)' },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">
            {subTab === 'libro'
              ? `Libro Diario de Comprobantes (${filteredVouchers.length})`
              : `Saldos por Cuenta PUC (${data.accountBalances.length})`}
          </div>
          {subTab === 'libro' && (
            <CompactDateSearch
              dateFrom={dateFrom}
              dateTo={dateTo}
              onDateFrom={setDateFrom}
              onDateTo={setDateTo}
              search={search}
              onSearch={setSearch}
              placeholder="Buscar comprobante, cuenta PUC o tercero..."
            />
          )}
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            {subTab === 'libro' ? (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Comprobante</th>
                    <th>Fecha</th>
                    <th>Débito (PUC)</th>
                    <th>Crédito (PUC)</th>
                    <th>Tercero</th>
                    <th>Concepto</th>
                    <th>Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVouchers.map((v) => (
                    <tr key={v.id}>
                      <td style={{ fontWeight: 800 }}>{v.code}</td>
                      <td>{formatDateTimeLabel(v.createdAt)}</td>
                      <td>
                        <strong>{v.debitAccountCode}</strong> · {v.debitAccountName}
                      </td>
                      <td>
                        <strong>{v.creditAccountCode}</strong> · {v.creditAccountName}
                      </td>
                      <td>{v.thirdPartyName}</td>
                      <td>{v.concept}</td>
                      <td style={{ fontWeight: 800 }}>{formatCop(v.amount)}</td>
                    </tr>
                  ))}
                  {filteredVouchers.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        Sin comprobantes contables para los filtros actuales.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Código PUC</th>
                    <th>Nombre de la Cuenta</th>
                    <th>Naturaleza</th>
                    <th>Total Débitos</th>
                    <th>Total Créditos</th>
                    <th>Saldo Neto</th>
                  </tr>
                </thead>
                <tbody>
                  {data.accountBalances.map((b) => (
                    <tr key={b.accountId}>
                      <td style={{ fontWeight: 800 }}>{b.code}</td>
                      <td>{b.name}</td>
                      <td>
                        <span className="pk-badge pk-badge-blue">{b.category}</span>
                      </td>
                      <td>{formatCop(b.totalDebits)}</td>
                      <td>{formatCop(b.totalCredits)}</td>
                      <td style={{ fontWeight: 800 }}>{formatCop(b.netBalance)}</td>
                    </tr>
                  ))}
                  {data.accountBalances.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No hay saldos PUC calculados aún.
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
