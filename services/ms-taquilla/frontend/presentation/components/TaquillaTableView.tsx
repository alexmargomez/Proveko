import React from 'react';
import { formatCop, PkPrintButton, PkProgressBar } from '@platform/ui-sdk';
import type { Ticket, TicketingEvent } from '../../domain/models';
import { buildTicketPrintPayload } from '../../domain/documents';
import { computeEventCapacity } from '../../domain/rules';

export interface TaquillaTableViewProps {
  readonly filteredTickets: readonly Ticket[];
  readonly events: readonly TicketingEvent[];
  readonly onOpenCreateEvent: () => void;
}

export const TaquillaTableView: React.FC<TaquillaTableViewProps> = ({
  filteredTickets,
  events,
  onOpenCreateEvent,
}) => (
  <div className="pk-stack">
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">🧾 Boletas Emitidas en Turno ({filteredTickets.length})</div>
      </div>
      <div className="pk-card-body">
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Boleta</th>
                <th>Fecha / Hora</th>
                <th>Comprador</th>
                <th>Evento / Función</th>
                <th>Localidad</th>
                <th>Cant.</th>
                <th>Unitario</th>
                <th>Total</th>
                <th>Tirilla 80mm</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                    No se encontraron boletas con el criterio aplicado.
                  </td>
                </tr>
              ) : (
                filteredTickets.map((tkt) => (
                  <tr key={tkt.id}>
                    <td>
                      <span className="pk-badge pk-badge-amber">{tkt.code}</span>
                    </td>
                    <td>{tkt.createdAt}</td>
                    <td style={{ fontWeight: 700 }}>{tkt.customerName}</td>
                    <td>{tkt.eventName}</td>
                    <td>
                      <span className="pk-badge pk-badge-blue">{tkt.zone}</span>
                    </td>
                    <td style={{ fontWeight: 800 }}>{tkt.qty}</td>
                    <td>{formatCop(tkt.unitPrice)}</td>
                    <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                      {formatCop(tkt.total)}
                    </td>
                    <td>
                      <PkPrintButton label="🖨️ Tirilla 80mm" payload={buildTicketPrintPayload(tkt)} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">🎭 Cartelera y Control de Aforo ({events.length})</div>
        <button
          type="button"
          className="pk-btn pk-btn-outline pk-btn-sm"
          onClick={onOpenCreateEvent}
        >
          + Crear Función
        </button>
      </div>
      <div className="pk-card-body">
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Evento / Función</th>
                <th>Escenario</th>
                <th>Fecha</th>
                <th>Localidad</th>
                <th>Tarifa Base</th>
                <th>Ocupación Aforo</th>
                <th>Disponibles</th>
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => {
                const { available, pct, tone } = computeEventCapacity(ev);
                return (
                  <tr key={ev.id}>
                    <td>
                      <span className="pk-badge pk-badge-blue">{ev.code}</span>
                    </td>
                    <td style={{ fontWeight: 700 }}>{ev.name}</td>
                    <td>{ev.venue || '—'}</td>
                    <td>{ev.eventDate || '—'}</td>
                    <td>{ev.zone}</td>
                    <td>{formatCop(ev.basePrice)}</td>
                    <td style={{ minWidth: 190 }}>
                      <PkProgressBar
                        label={`${ev.soldCount} / ${ev.capacity > 0 ? ev.capacity : '∞'}`}
                        valueLabel={ev.capacity > 0 ? `${pct}%` : 'Libre'}
                        pct={pct}
                        tone={tone}
                      />
                    </td>
                    <td>
                      <span
                        className={`pk-badge ${available === 0 ? 'pk-badge-rose' : 'pk-badge-emerald'}`}
                      >
                        {available === null ? 'Libre' : available === 0 ? 'Agotado' : `${available} cupos`}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
);
