import React from 'react';
import {
  formatCop,
  ModuleGate,
  PkDistributionStrip,
  PkKpiRow,
  PkLiveHeader,
} from '@platform/ui-sdk';
import type { TaquillaRepository } from '../../domain/ports';
import { BoxOfficeStudioModal } from '../components/BoxOfficeStudioModal';
import { CreateEventModal } from '../components/CreateEventModal';
import { TaquillaBoardView } from '../components/TaquillaBoardView';
import { TaquillaFilterBar } from '../components/TaquillaFilterBar';
import { TaquillaTableView } from '../components/TaquillaTableView';
import { useTaquillaWorkspace } from '../hooks/useTaquillaWorkspace';

export interface TaquillaPageProps {
  readonly repository: TaquillaRepository;
}

export const TaquillaPage: React.FC<TaquillaPageProps> = ({ repository }) => {
  const ws = useTaquillaWorkspace(repository);

  return (
    <ModuleGate module="venta_boletas">
      <div className="pk-stack">
        <PkKpiRow
          items={[
            { label: 'Funciones en Cartelera', value: String(ws.events.length), color: 'var(--pk-primary)' },
            { label: 'Entradas Despachadas', value: String(ws.metrics.totalAdmissions), color: 'var(--pk-emerald)' },
            { label: 'Recaudo Total Taquilla', value: formatCop(ws.metrics.totalBoxOffice), color: '#0f172a' },
            { label: 'Próxima Boleta', value: ws.nextCode, color: 'var(--pk-amber)' },
          ]}
        />

        {ws.metrics.totalCapacity > 0 && (
          <PkDistributionStrip
            title="Ocupación Consolidada de Escenarios y Localidades"
            segments={[
              {
                label: 'Sillas / Cupos Vendidos',
                value: ws.metrics.totalSoldSeats,
                displayValue: `${ws.metrics.totalSoldSeats} entradas`,
                color: '#2563eb',
              },
              {
                label: 'Aforo Disponible en Taquilla',
                value: ws.metrics.totalRemainingSeats,
                displayValue: `${ws.metrics.totalRemainingSeats} libres`,
                color: '#10b981',
              },
            ]}
          />
        )}

        <PkLiveHeader
          title="Taquilla y Aforo de Eventos"
          liveLabel="Taquilla activa"
          subtitle="Supervisa el llenado en vivo de cada función, controla cupos por localidad y emite boletas térmicas al instante."
          displayMode={ws.displayMode}
          onDisplayModeChange={ws.setDisplayMode}
          boardLabel="🎛️ Cartelera y Boletas"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Emitir Boletas"
          onPrimaryAction={() => ws.openBoxOfficeStudio()}
          pills={[
            { key: 'ALL', label: 'Todas las Localidades', count: ws.tickets.length },
            { key: 'Palco Empresarial', label: '👑 VIP / Palco', count: ws.metrics.countByZone['Palco Empresarial'] || 0 },
            { key: 'VIP / Preferencial', label: '💎 Preferencial', count: ws.metrics.countByZone['VIP / Preferencial'] || 0 },
            { key: 'General', label: '🎟️ General', count: ws.metrics.countByZone['General'] || 0 },
            { key: 'Cortesía Autorizada', label: '🎁 Cortesías', count: ws.metrics.countByZone['Cortesía Autorizada'] || 0 },
          ]}
          activePill={ws.zonePillFilter}
          onPillChange={ws.setZonePillFilter}
          extraActions={
            <>
              <button
                type="button"
                className="pk-btn pk-btn-outline"
                onClick={() => ws.setShowEventModal(true)}
              >
                + Crear Función
              </button>
              <button type="button" className="pk-btn pk-btn-outline" onClick={ws.handleExportCsv}>
                📥 Exportar CSV
              </button>
            </>
          }
        />

        <TaquillaFilterBar
          searchQuery={ws.searchQuery}
          onSearchQueryChange={ws.setSearchQuery}
          eventFilter={ws.eventFilter}
          onEventFilterChange={ws.setEventFilter}
          events={ws.events}
          filteredTicketsCount={ws.filteredTickets.length}
        />

        {ws.displayMode === 'board' ? (
          <TaquillaBoardView
            filteredEvents={ws.filteredEvents}
            filteredTickets={ws.filteredTickets}
            busy={ws.busy}
            onOpenCreateEvent={() => ws.setShowEventModal(true)}
            onIssueForEvent={ws.openBoxOfficeStudio}
          />
        ) : (
          <TaquillaTableView
            filteredTickets={ws.filteredTickets}
            events={ws.events}
            onOpenCreateEvent={() => ws.setShowEventModal(true)}
          />
        )}
      </div>

      <BoxOfficeStudioModal
        open={ws.boxOfficeStudioOpen}
        busy={ws.busy}
        nextCode={ws.nextCode}
        events={ws.events}
        customers={ws.customers}
        hasClientes={ws.hasClientes}
        draft={ws.ticketDraft}
        activeEvent={ws.activeEvent}
        qtyNumber={ws.qtyNumber}
        previewTotal={ws.previewTotal}
        availableForSelected={ws.availableForSelected}
        onClose={() => ws.setBoxOfficeStudioOpen(false)}
        onZoneChange={ws.handleZoneCardChange}
        onSelectEvent={ws.handleSelectEvent}
        onSelectCustomer={ws.handleSelectCustomer}
        onOpenCreateEvent={() => ws.setShowEventModal(true)}
        onPatchDraft={ws.patchTicketDraft}
        onSubmit={ws.handleIssueTicket}
      />

      <CreateEventModal
        open={ws.showEventModal}
        busy={ws.busy}
        nextEventCode={ws.nextEventCode}
        draft={ws.eventDraft}
        onClose={() => ws.setShowEventModal(false)}
        onPatchDraft={ws.patchEventDraft}
        onSubmit={ws.handleCreateEvent}
      />
    </ModuleGate>
  );
};
