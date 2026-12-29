import React from 'react';
import {
  ModuleGate,
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  formatCop,
} from '@platform/ui-sdk';
import { buildStayHistoryPrintPayload } from '../../domain/documents';
import { computeStayHistoryTotals, formatStayDateTime } from '../../domain/rules';
import type { useHoteleriaWorkspace } from '../hooks/useHoteleriaWorkspace';

export interface StayHistorySectionProps {
  readonly ws: ReturnType<typeof useHoteleriaWorkspace>;
}

export const StayHistorySection: React.FC<StayHistorySectionProps> = ({ ws }) => {
  const totals = computeStayHistoryTotals(ws.filteredStayHistory);

  return (
    <ModuleGate module="historial_estadias">
      <div className="pk-stack">
        <PkLiveHeader
          title="Historial de Estadías y Check-Outs"
          subtitle="Trazabilidad completa en el tiempo de huéspedes alojados, consumos extras a la habitación y factura POS liquidada."
          extraActions={
            <div className="pk-row-actions">
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                disabled={ws.busy}
                onClick={() => void ws.reload()}
              >
                Actualizar
              </button>
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={ws.handleExportStayHistoryCsv}
              >
                Exportar CSV
              </button>
            </div>
          }
        />

        <PkKpiRow
          items={[
            {
              label: 'Check-Outs Liquidados',
              value: String(ws.filteredStayHistory.length),
              color: 'var(--pk-primary)',
            },
            {
              label: 'Facturación Consolidada',
              value: formatCop(totals.totalBilled),
              color: 'var(--pk-emerald)',
            },
            {
              label: 'Noches Alojadas',
              value: String(totals.totalNights),
              color: 'var(--pk-navy)',
            },
            {
              label: 'Consumos Extras Facturados',
              value: formatCop(totals.totalExtras),
              color: 'var(--pk-amber)',
            },
          ]}
        />

        <div className="pk-card">
          <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div className="pk-card-title">
                Bitácora de Estadías Finalizadas ({ws.filteredStayHistory.length})
              </div>
              <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 2 }}>
                Consulta en el tiempo por fecha de Check-Out, folio, huésped, habitación o número de factura.
              </div>
            </div>

            <div className="pk-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
              <input
                type="date"
                className="pk-input"
                style={{ width: 148, minHeight: 36 }}
                aria-label="Fecha inicial Check-Out"
                title="Desde fecha"
                value={ws.historyDateFrom}
                onChange={(e) => ws.setHistoryDateFrom(e.target.value)}
              />
              <input
                type="date"
                className="pk-input"
                style={{ width: 148, minHeight: 36 }}
                aria-label="Fecha final Check-Out"
                title="Hasta fecha"
                value={ws.historyDateTo}
                onChange={(e) => ws.setHistoryDateTo(e.target.value)}
              />
              {(ws.historyDateFrom || ws.historyDateTo) && (
                <button
                  type="button"
                  className="pk-btn pk-btn-ghost pk-btn-sm"
                  onClick={() => {
                    ws.setHistoryDateFrom('');
                    ws.setHistoryDateTo('');
                  }}
                >
                  Limpiar fechas
                </button>
              )}
              <input
                className="pk-input"
                style={{ minWidth: 'min(100%, 240px)', minHeight: 36 }}
                placeholder="Buscar folio CHK, factura FEVP, huésped o hab..."
                value={ws.historySearch}
                onChange={(e) => ws.setHistorySearch(e.target.value)}
              />
            </div>
          </div>

          <div className="pk-card-body">
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Fecha Check-Out</th>
                    <th>Folio</th>
                    <th>Habitación</th>
                    <th>Huésped / NIT</th>
                    <th>Estadía y Extras</th>
                    <th>Factura POS</th>
                    <th>Total</th>
                    <th>Trazabilidad</th>
                  </tr>
                </thead>
                <tbody>
                  {ws.filteredStayHistory.map((rec) => (
                    <tr key={rec.id}>
                      <td>
                        <div style={{ fontWeight: 700, fontSize: 12.5 }}>
                          {formatStayDateTime(rec.checkOutAt)}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                          Ingreso: {rec.checkInDate || '—'}
                        </div>
                      </td>
                      <td>
                        <strong>{rec.checkInCode || rec.id.toUpperCase()}</strong>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{rec.roomNumber}</div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                          {rec.roomType} · {rec.floor}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{rec.guestName || 'Huésped Registrado'}</div>
                        {rec.guestDoc && (
                          <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{rec.guestDoc}</div>
                        )}
                      </td>
                      <td>
                        <div>
                          {rec.nights} noche(s) · {formatCop(rec.lodgingTotal)}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                          {rec.extrasTotal > 0
                            ? `+ Extras: ${formatCop(rec.extrasTotal)}`
                            : 'Sin cargos adicionales'}
                        </div>
                      </td>
                      <td>
                        {ws.hasService('ms-facturacion') && rec.invoiceNumber ? (
                          <button
                            type="button"
                            className="pk-badge pk-badge-emerald"
                            style={{ cursor: 'pointer', border: 'none' }}
                            onClick={() => ws.openInvoiceInPos(rec.invoiceNumber)}
                          >
                            {rec.invoiceNumber}
                          </button>
                        ) : (
                          <span className="pk-badge pk-badge-emerald">
                            {rec.invoiceNumber || 'FACTURADO'}
                          </span>
                        )}
                      </td>
                      <td style={{ fontWeight: 800 }}>{formatCop(rec.grandTotal)}</td>
                      <td>
                        <div className="pk-row-actions">
                          <button
                            type="button"
                            className="pk-btn pk-btn-outline pk-btn-sm"
                            onClick={() => ws.setSelectedStayRecord(rec)}
                          >
                            Ver Expediente
                          </button>
                          <PkPrintButton
                            label="Folio"
                            payload={buildStayHistoryPrintPayload(rec)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {ws.filteredStayHistory.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}
                      >
                        No hay estadías liquidadas para los filtros aplicados. Todo Check-Out facturado queda almacenado aquí.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </ModuleGate>
  );
};
