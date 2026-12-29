import React from 'react';
import { PkSimpleSelect } from '@platform/ui-sdk';
import type { TicketingEvent } from '../../domain/models';

export interface TaquillaFilterBarProps {
  readonly searchQuery: string;
  readonly onSearchQueryChange: (value: string) => void;
  readonly eventFilter: string;
  readonly onEventFilterChange: (value: string) => void;
  readonly events: readonly TicketingEvent[];
  readonly filteredTicketsCount: number;
}

export const TaquillaFilterBar: React.FC<TaquillaFilterBarProps> = ({
  searchQuery,
  onSearchQueryChange,
  eventFilter,
  onEventFilterChange,
  events,
  filteredTicketsCount,
}) => (
  <div className="pk-card" style={{ padding: '12px 18px' }}>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 14,
        flexWrap: 'wrap',
      }}
    >
      <input
        className="pk-input pk-datatable-search"
        style={{ flex: 1, minWidth: 'min(100%, 260px)' }}
        placeholder="🔎 Buscar por código de boleta, evento, escenario, localidad o comprador..."
        value={searchQuery}
        onChange={(e) => onSearchQueryChange(e.target.value)}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ minWidth: 'min(100%, 270px)' }}>
          <PkSimpleSelect
            ariaLabel="Filtrar por función o evento"
            value={eventFilter}
            onChange={onEventFilterChange}
            allowClear
            placeholder="Todas las funciones en cartelera"
            options={[
              { value: '', label: 'Todas las funciones en cartelera' },
              ...events.map((ev) => ({
                value: ev.id,
                label: `${ev.code} — ${ev.name}`,
                sublabel: ev.zone,
              })),
            ]}
          />
        </div>
        <span className="pk-badge pk-badge-slate">{filteredTicketsCount} boletas</span>
      </div>
    </div>
  </div>
);
