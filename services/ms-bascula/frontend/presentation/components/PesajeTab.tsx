import React, { useMemo, useState } from 'react';
import {
  ModuleGate,
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  PkSimpleSelect,
  PkTicketCard,
} from '@platform/ui-sdk';
import type {
  CargoRoute,
  Carrier,
  DisplayMode,
  Driver,
  HeavyVehicle,
  ScaleTicket,
} from '../../domain/models';
import {
  axleBadgeTone,
  buildTicketPills,
  buildTicketPrintPayload,
  classifyAxleGroup,
  filterTickets,
  shortAxleBadge,
} from '../../domain/rules';
import { ScaleLedPanel } from './ScaleLedPanel';
import { TicketsTableView } from './TicketsTableView';

export interface PesajeTabProps {
  readonly tickets: readonly ScaleTicket[];
  readonly vehicles: readonly HeavyVehicle[];
  readonly drivers: readonly Driver[];
  readonly carriers: readonly Carrier[];
  readonly routes: readonly CargoRoute[];
  readonly vehicleMap: ReadonlyMap<string, HeavyVehicle>;
  readonly nextTicketCode: string;
  readonly activeLedTicket: ScaleTicket | null;
  readonly dualSignatureEnabled: boolean;
  readonly ledGross: number;
  readonly ledTare: number;
  readonly ledNet: number;
  readonly totalNetDispatchedKg: number;
  readonly totalTons: string;
  readonly onSelectMonitoredTicket: (id: string) => void;
  readonly onOpenWeighStudio: () => void;
  readonly onOpenVehicleModal: () => void;
  readonly onOpenDriverModal: () => void;
  readonly onExportCsv: () => void;
}

export const PesajeTab: React.FC<PesajeTabProps> = ({
  tickets,
  vehicles,
  drivers,
  carriers,
  routes,
  vehicleMap,
  nextTicketCode,
  activeLedTicket,
  dualSignatureEnabled,
  ledGross,
  ledTare,
  ledNet,
  totalNetDispatchedKg,
  totalTons,
  onSelectMonitoredTicket,
  onOpenWeighStudio,
  onOpenVehicleModal,
  onOpenDriverModal,
  onExportCsv,
}) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');
  const [ticketPill, setTicketPill] = useState<string>('all');
  const [ticketSearch, setTicketSearch] = useState('');
  const [carrierFilter, setCarrierFilter] = useState('');

  const ticketPills = useMemo(
    () => buildTicketPills(tickets, routes, vehicleMap),
    [tickets, routes, vehicleMap]
  );

  const filteredTickets = useMemo(
    () => filterTickets(tickets, vehicleMap, { carrierFilter, ticketPill, ticketSearch }),
    [tickets, vehicleMap, carrierFilter, ticketPill, ticketSearch]
  );

  return (
    <ModuleGate module="pesaje_camionero">
      <div className="pk-stack">
        <PkLiveHeader
          title="Terminal Industrial de Pesaje Camionero"
          liveLabel="Báscula en línea"
          subtitle="Monitoreo digital de celdas de carga, destare certificado por configuración de ejes y emisión oficial de tiquetes."
          pills={ticketPills}
          activePill={ticketPill}
          onPillChange={setTicketPill}
          displayMode={displayMode}
          onDisplayModeChange={setDisplayMode}
          boardLabel="🎛️ Cabina de Pesaje"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Registrar Pesaje"
          onPrimaryAction={onOpenWeighStudio}
          extraActions={
            <>
              <button type="button" className="pk-btn pk-btn-outline" onClick={onOpenVehicleModal}>
                + Camión
              </button>
              <button type="button" className="pk-btn pk-btn-outline" onClick={onOpenDriverModal}>
                + Conductor
              </button>
              <button type="button" className="pk-btn pk-btn-outline" onClick={onExportCsv}>
                📥 CSV
              </button>
            </>
          }
        />

        <ScaleLedPanel
          activeLedTicket={activeLedTicket}
          nextTicketCode={nextTicketCode}
          dualSignatureEnabled={dualSignatureEnabled}
          ledGross={ledGross}
          ledTare={ledTare}
          ledNet={ledNet}
          totalTons={totalTons}
          totalTickets={tickets.length}
          totalNetDispatchedKg={totalNetDispatchedKg}
          onOpenWeighStudio={onOpenWeighStudio}
        />

        <PkKpiRow
          items={[
            { label: 'Tiquetes Certificados', value: String(tickets.length), color: 'var(--pk-primary)' },
            {
              label: 'Peso Neto Acumulado',
              value: `${totalNetDispatchedKg.toLocaleString('es-CO')} kg`,
              color: 'var(--pk-emerald)',
            },
            { label: 'Toneladas Despachadas', value: `${totalTons} Ton`, color: '#0f172a' },
            {
              label: 'Flota Habilitada',
              value: `${vehicles.length} camiones · ${drivers.length} cond.`,
              color: 'var(--pk-amber)',
            },
          ]}
        />

        <div className="pk-card">
          <div className="pk-datatable-toolbar" style={{ borderBottom: 'none' }}>
            <input
              className="pk-input pk-datatable-search"
              placeholder="🔎 Filtrar tiquetes por #TIQ, placa, conductor, transportadora o carga..."
              value={ticketSearch}
              onChange={(e) => setTicketSearch(e.target.value)}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 'min(100%, 260px)' }}>
                <PkSimpleSelect
                  ariaLabel="Filtrar por empresa transportadora"
                  value={carrierFilter}
                  onChange={setCarrierFilter}
                  allowClear
                  placeholder="Todas las transportadoras"
                  options={[
                    { value: '', label: 'Todas las transportadoras' },
                    ...carriers.map((c) => ({
                      value: c.id,
                      label: c.name,
                      sublabel: c.nit,
                    })),
                  ]}
                />
              </div>
              <span className="pk-badge pk-badge-slate">{filteredTickets.length} tiquetes</span>
            </div>
          </div>
        </div>

        {displayMode === 'board' ? (
          filteredTickets.length === 0 ? (
            <div className="pk-card">
              <div className="pk-card-body" style={{ textAlign: 'center', padding: 42, color: 'var(--pk-muted)' }}>
                {tickets.length === 0
                  ? 'No hay pesajes registrados todavía. Usa "+ Registrar Pesaje" para abrir la cabina industrial.'
                  : 'No se encontraron tiquetes de pesaje con los filtros aplicados.'}
              </div>
            </div>
          ) : (
            <div className="pk-cards-showcase">
              {filteredTickets.map((tk) => {
                const veh = vehicleMap.get(tk.vehicleId) || vehicleMap.get(tk.plate);
                const axleLabel = shortAxleBadge(veh?.axleConfig);
                const badgeTone = axleBadgeTone(classifyAxleGroup(veh?.axleConfig));
                const isMonitored = activeLedTicket?.id === tk.id;
                return (
                  <PkTicketCard
                    key={tk.id}
                    code={`#TIQ-${tk.id}`}
                    timeAgo={tk.date}
                    channelBadge={{ label: `🚛 ${tk.plate} · ${axleLabel}`, tone: badgeTone }}
                    title={tk.cargoDesc}
                    subtitle={`Conductor: ${tk.driverName}`}
                    metaLine={`🏢 ${tk.carrierName}`}
                    items={[
                      { name: 'Peso Bruto Plataforma', amount: `${tk.grossKg.toLocaleString('es-CO')} kg` },
                      { name: 'Peso Tara Destarado', amount: `-${tk.tareKg.toLocaleString('es-CO')} kg` },
                      { name: 'Humedad / Merma Lab.', amount: '0.0% · Estándar' },
                    ]}
                    totalLabel="PESO NETO"
                    totalValue={`${tk.netKg.toLocaleString('es-CO')} KG (${(tk.netKg / 1000).toFixed(2)} t)`}
                    processNodes={[
                      { step: 1, label: '1. Entrada Bruto', status: 'done' },
                      { step: 2, label: '2. Destare', status: 'done' },
                      { step: 3, label: '3. Tiquete Oficial', status: 'done' },
                    ]}
                    statusPill={{ label: tk.status || 'Tiquete Oficial Certificado', tone: 'emerald' }}
                    secondaryActions={
                      <>
                        <button
                          type="button"
                          className={`pk-btn ${isMonitored ? 'pk-btn-emerald' : 'pk-btn-outline'} pk-btn-sm`}
                          onClick={() => onSelectMonitoredTicket(tk.id)}
                        >
                          {isMonitored ? '📟 En Visor LED' : '📟 Ver en LED'}
                        </button>
                        <PkPrintButton
                          label="🖨️ Imprimir Tiquete"
                          payload={buildTicketPrintPayload(tk, dualSignatureEnabled)}
                          variant="primary"
                        />
                      </>
                    }
                  />
                );
              })}
            </div>
          )
        ) : (
          <TicketsTableView
            tickets={filteredTickets}
            vehicleMap={vehicleMap}
            dualSignatureEnabled={dualSignatureEnabled}
          />
        )}
      </div>
    </ModuleGate>
  );
};
