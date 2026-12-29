import React from 'react';
import {
  formatCop,
  PkPrintButton,
  PkProgressBar,
  PkTicketCard,
} from '@platform/ui-sdk';
import type { Ticket, TicketingEvent } from '../../domain/models';
import { buildTicketPrintPayload } from '../../domain/documents';
import {
  computeEventCapacity,
  resolveEventZoneTone,
  resolveTicketZoneTone,
} from '../../domain/rules';

export interface TaquillaBoardViewProps {
  readonly filteredEvents: readonly TicketingEvent[];
  readonly filteredTickets: readonly Ticket[];
  readonly busy: boolean;
  readonly onOpenCreateEvent: () => void;
  readonly onIssueForEvent: (event: TicketingEvent) => void;
}

export const TaquillaBoardView: React.FC<TaquillaBoardViewProps> = ({
  filteredEvents,
  filteredTickets,
  busy,
  onOpenCreateEvent,
  onIssueForEvent,
}) => (
  <div className="pk-stack">
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">
          🎭 Cartelera en Vivo y Medidores de Aforo ({filteredEvents.length})
        </div>
        <button
          type="button"
          className="pk-btn pk-btn-outline pk-btn-sm"
          onClick={onOpenCreateEvent}
        >
          + Programar Nueva Función
        </button>
      </div>
      <div className="pk-card-body">
        {filteredEvents.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 24 }}>
            No hay funciones activas que coincidan con el filtro actual.
          </div>
        ) : (
          <div className="pk-cards-showcase">
            {filteredEvents.map((ev) => {
              const { capacity, sold, available, pct, tone, soldOut } = computeEventCapacity(ev);
              return (
                <PkTicketCard
                  key={ev.id}
                  code={ev.code}
                  timeAgo={`📅 ${ev.eventDate || 'Fecha abierta'} · 📍 ${ev.venue || 'Escenario Principal'}`}
                  channelBadge={{
                    label: ev.zone,
                    tone: resolveEventZoneTone(ev.zone),
                  }}
                  title={ev.name}
                  subtitle={`Escenario: ${ev.venue || 'Principal'}`}
                  items={[
                    { name: 'Tarifa base localidad', amount: formatCop(ev.basePrice) },
                    {
                      name: 'Cupos disponibles',
                      amount: available === null ? 'Aforo libre' : `${available} de ${capacity}`,
                    },
                  ]}
                  extraBody={
                    <PkProgressBar
                      label={`Ocupación (${sold} vendidas)`}
                      valueLabel={capacity > 0 ? `${pct}% ocupado` : 'Sin tope'}
                      pct={pct}
                      tone={tone}
                    />
                  }
                  statusPill={{
                    label: soldOut
                      ? 'Localidad Agotada'
                      : available !== null && available <= 15
                      ? 'Últimas Entradas'
                      : 'Venta Habilitada',
                    tone: soldOut
                      ? 'rose'
                      : available !== null && available <= 15
                      ? 'amber'
                      : 'emerald',
                  }}
                  primaryAction={{
                    label: soldOut ? '🚫 Función Agotada' : '🎟️ Emitir Boletas de esta Función',
                    tone: soldOut ? 'coral' : 'blue',
                    disabled: busy || soldOut,
                    onClick: () => onIssueForEvent(ev),
                  }}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>

    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">
          🧾 Colillas y Boletas Desprendibles Emitidas ({filteredTickets.length})
        </div>
      </div>
      <div className="pk-card-body">
        {filteredTickets.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
            Aún no se registran boletas para la selección actual. Usa el botón &ldquo;+ Emitir Boletas&rdquo; para despachar entradas.
          </div>
        ) : (
          <div className="pk-cards-showcase">
            {filteredTickets.map((tkt) => (
              <PkTicketCard
                key={tkt.id}
                code={`🎟️ ${tkt.code}`}
                timeAgo={tkt.createdAt}
                channelBadge={{
                  label: tkt.zone,
                  tone: resolveTicketZoneTone(tkt.zone),
                }}
                title={tkt.eventName}
                subtitle={`👤 ${tkt.customerName}${tkt.customerNit ? ` · Doc: ${tkt.customerNit}` : ''}`}
                items={[
                  {
                    qty: tkt.qty,
                    name: `Acceso ${tkt.zone} (${formatCop(tkt.unitPrice)} c/u)`,
                    amount: formatCop(tkt.total),
                  },
                ]}
                totalLabel="TOTAL TAQUILLA"
                totalValue={formatCop(tkt.total)}
                paymentLabel={tkt.paymentMethod}
                statusPill={{ label: `${tkt.qty} entrada(s) autorizada(s)`, tone: 'emerald' }}
                secondaryActions={
                  <PkPrintButton label="🖨️ Imprimir Tirilla 80mm" payload={buildTicketPrintPayload(tkt)} />
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
);
