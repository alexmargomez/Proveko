import React, { useMemo, useState } from 'react';
import {
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import { buildHistoryComandaPrintPayload, buildHistoryCsv } from '../../domain/documents';
import type { OrderChannel, OrderHistoryRecord } from '../../domain/models';
import { channelBadgeFor, formatHistoryDateTime, normalizeChannel } from '../../domain/rules';
import { computeHistoryChannelCounts, filterOrderHistory } from '../../domain/selectors';
import { HistoryDetailModal } from './HistoryDetailModal';

export interface ComandasHistoryProps {
  history: OrderHistoryRecord[];
  busy: boolean;
  embedded?: boolean;
  onRefresh: () => void;
  onOpenInvoiceModule?: (invoiceNumber: string) => void;
}

export const ComandasHistorySection: React.FC<ComandasHistoryProps> = ({
  history,
  busy,
  embedded = false,
  onRefresh,
  onOpenInvoiceModule,
}) => {
  const [channelPill, setChannelPill] = useState<'ALL' | OrderChannel>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<OrderHistoryRecord | null>(null);

  const filtered = useMemo(
    () => filterOrderHistory(history, channelPill, dateFrom, dateTo, search),
    [history, channelPill, dateFrom, dateTo, search]
  );
  const counts = useMemo(() => computeHistoryChannelCounts(history), [history]);
  const totalBilled = useMemo(() => filtered.reduce((acc, r) => acc + r.total, 0), [filtered]);
  const totalDishesServed = useMemo(
    () =>
      filtered.reduce((acc, r) => acc + (r.items || []).reduce((sum, it) => sum + it.qty, 0), 0),
    [filtered]
  );
  const averageTicket = filtered.length > 0 ? Math.round(totalBilled / filtered.length) : 0;

  const handleExportCsv = () => {
    const csv = buildHistoryCsv(filtered);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  };

  return (
    <div className="pk-stack">
      {!embedded && (
        <>
          <PkLiveHeader
            title="Historial y Trazabilidad de Comandas"
            subtitle="Registro auditable en el tiempo de cada comanda abierta, platos despachados, mesero responsable y factura POS liquidada."
            pills={[
              { key: 'ALL', label: 'Todos los Canales', count: counts.all },
              { key: 'MESA', label: 'Salón / Mesas', count: counts.mesa },
              { key: 'DOMICILIO', label: 'Domicilios', count: counts.domicilio },
              { key: 'PARA_LLEVAR', label: 'Para llevar', count: counts.llevar },
            ]}
            activePill={channelPill}
            onPillChange={(k) => setChannelPill(k as 'ALL' | OrderChannel)}
            extraActions={
              <div className="pk-row-actions">
                <button
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  disabled={busy}
                  onClick={onRefresh}
                >
                  Actualizar
                </button>
                <button
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  onClick={handleExportCsv}
                >
                  Exportar CSV
                </button>
              </div>
            }
          />
          <PkKpiRow
            items={[
              { label: 'Comandas Liquidadas', value: String(filtered.length), color: 'var(--pk-primary)' },
              { label: 'Facturación Consolidada', value: formatCop(totalBilled), color: 'var(--pk-emerald)' },
              { label: 'Ticket Promedio', value: formatCop(averageTicket), color: 'var(--pk-navy)' },
              { label: 'Platos y Bebidas Servidos', value: String(totalDishesServed), color: 'var(--pk-amber)' },
            ]}
          />
        </>
      )}

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div className="pk-card-title">
              Bitácora Histórica de Comandas Facturadas ({filtered.length})
            </div>
            <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 2 }}>
              Filtra por rango de fechas, número de factura, mesero, mesa o plato consumido.
            </div>
          </div>

          <div className="pk-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
            <input
              type="date"
              className="pk-input"
              style={{ width: 148, minHeight: 36 }}
              aria-label="Fecha inicial"
              title="Desde fecha"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <input
              type="date"
              className="pk-input"
              style={{ width: 148, minHeight: 36 }}
              aria-label="Fecha final"
              title="Hasta fecha"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
            {(dateFrom || dateTo) && (
              <button
                type="button"
                className="pk-btn pk-btn-ghost pk-btn-sm"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                Limpiar fechas
              </button>
            )}
            <input
              className="pk-input"
              style={{ minWidth: 'min(100%, 240px)', minHeight: 36 }}
              placeholder="Buscar #comanda, FEVP, mesero, cliente o plato..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {embedded && (
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={handleExportCsv}
              >
                CSV
              </button>
            )}
          </div>
        </div>

        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Fecha / Hora Cierre</th>
                  <th>Comanda</th>
                  <th>Canal</th>
                  <th>Mesa / Cliente</th>
                  <th>Mesero</th>
                  <th>Factura Asociada</th>
                  <th>Total</th>
                  <th>Trazabilidad</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((rec) => {
                  const badge = channelBadgeFor(normalizeChannel(rec.channel));
                  const unitCount = (rec.items || []).reduce((s, it) => s + it.qty, 0);
                  return (
                    <tr key={rec.id}>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 12.5 }}>
                          {formatHistoryDateTime(rec.closedAt)}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                          Apertura: {formatHistoryDateTime(rec.openedAt)}
                        </div>
                      </td>
                      <td>
                        <strong>{rec.orderCode || rec.id.toUpperCase()}</strong>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                          {unitCount} unidad(es)
                        </div>
                      </td>
                      <td>
                        <span className={`pk-ticket-channel ${badge.tone}`}>{badge.label}</span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{rec.tableName}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>
                          {rec.customerName
                            ? `${rec.customerName}${rec.customerPhone ? ` · ${rec.customerPhone}` : ''}`
                            : rec.deliveryAddress || rec.zone}
                        </div>
                      </td>
                      <td>
                        <div>{rec.waiter || 'Turno General'}</div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{rec.zone}</div>
                      </td>
                      <td>
                        {onOpenInvoiceModule && rec.invoiceNumber ? (
                          <button
                            type="button"
                            className="pk-badge pk-badge-emerald"
                            style={{ cursor: 'pointer', border: 'none' }}
                            title="Consultar en Facturación"
                            onClick={() => onOpenInvoiceModule(rec.invoiceNumber)}
                          >
                            {rec.invoiceNumber}
                          </button>
                        ) : (
                          <span className="pk-badge pk-badge-emerald">
                            {rec.invoiceNumber || 'FACTURADA'}
                          </span>
                        )}
                      </td>
                      <td style={{ fontWeight: 800 }}>{formatCop(rec.total)}</td>
                      <td>
                        <div className="pk-row-actions">
                          <button
                            type="button"
                            className="pk-btn pk-btn-outline pk-btn-sm"
                            onClick={() => setSelectedRecord(rec)}
                          >
                            Ver Expediente
                          </button>
                          <PkPrintButton
                            label="Imprimir"
                            payload={buildHistoryComandaPrintPayload(rec)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                      No se encontraron comandas liquidadas para los filtros seleccionados. Toda comanda cobrada en Caja POS queda registrada automáticamente aquí.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <HistoryDetailModal
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onOpenInvoiceModule={onOpenInvoiceModule}
      />
    </div>
  );
};
