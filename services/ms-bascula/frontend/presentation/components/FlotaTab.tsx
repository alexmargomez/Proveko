import React, { useMemo, useState } from 'react';
import { ModuleGate, PkKpiRow, PkLiveHeader, PkTicketCard } from '@platform/ui-sdk';
import type {
  Carrier,
  DisplayMode,
  Driver,
  FleetEntityKind,
  HeavyVehicle,
  ScaleTicket,
} from '../../domain/models';
import {
  buildVehicleStatsMap,
  filterCarriers,
  filterDrivers,
  filterVehicles,
  shortAxleBadge,
} from '../../domain/rules';
import { FlotaTablesView } from './FlotaTablesView';

export interface FlotaTabProps {
  readonly vehicles: readonly HeavyVehicle[];
  readonly drivers: readonly Driver[];
  readonly carriers: readonly Carrier[];
  readonly tickets: readonly ScaleTicket[];
  readonly nextVehicleCode: string;
  readonly onOpenFleetStudio: (entity: FleetEntityKind) => void;
}

export const FlotaTab: React.FC<FlotaTabProps> = ({
  vehicles,
  drivers,
  carriers,
  tickets,
  nextVehicleCode,
  onOpenFleetStudio,
}) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');
  const [fleetPill, setFleetPill] = useState<string>('all');
  const [fleetSearch, setFleetSearch] = useState('');

  const filteredVehicles = useMemo(() => filterVehicles(vehicles, fleetSearch), [vehicles, fleetSearch]);
  const filteredDrivers = useMemo(() => filterDrivers(drivers, fleetSearch), [drivers, fleetSearch]);
  const filteredCarriers = useMemo(() => filterCarriers(carriers, fleetSearch), [carriers, fleetSearch]);
  const vehicleStats = useMemo(() => buildVehicleStatsMap(vehicles, tickets), [vehicles, tickets]);

  return (
    <ModuleGate module="flota_conductores">
      <div className="pk-stack">
        <PkLiveHeader
          title="Centro Logístico de Flota, Conductores y Transportadoras"
          liveLabel="Directorio activo"
          subtitle="Control integral de tractocamiones con tara de referencia, operadores con licencia vigente y empresas de carga."
          pills={[
            { key: 'all', label: 'Visión 360° Flota', count: vehicles.length + drivers.length + carriers.length },
            { key: 'vehicles', label: '🚛 Tractocamiones', count: vehicles.length },
            { key: 'drivers', label: '🪪 Conductores', count: drivers.length },
            { key: 'carriers', label: '🏢 Transportadoras', count: carriers.length },
          ]}
          activePill={fleetPill}
          onPillChange={setFleetPill}
          displayMode={displayMode}
          onDisplayModeChange={setDisplayMode}
          boardLabel="🎛️ Tarjetas de Flota"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Vincular en Directorio"
          onPrimaryAction={() => {
            if (fleetPill === 'drivers') onOpenFleetStudio('driver');
            else if (fleetPill === 'carriers') onOpenFleetStudio('carrier');
            else onOpenFleetStudio('vehicle');
          }}
        />

        <PkKpiRow
          items={[
            { label: 'Flota Pesada', value: String(vehicles.length), color: 'var(--pk-primary)' },
            { label: 'Conductores Activos', value: String(drivers.length), color: 'var(--pk-emerald)' },
            { label: 'Transportadoras', value: String(carriers.length), color: 'var(--pk-amber)' },
            { label: 'Próximo Código Flota', value: nextVehicleCode, color: '#0f172a' },
          ]}
        />

        <div className="pk-card">
          <div className="pk-datatable-toolbar" style={{ borderBottom: 'none' }}>
            <input
              className="pk-input pk-datatable-search"
              placeholder="🔎 Buscar por placa, marca, configuración de ejes, cédula o empresa transportadora..."
              value={fleetSearch}
              onChange={(e) => setFleetSearch(e.target.value)}
            />
            <div className="pk-row-actions">
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={() => onOpenFleetStudio('vehicle')}
              >
                + Tractocamión
              </button>
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={() => onOpenFleetStudio('driver')}
              >
                + Conductor
              </button>
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={() => onOpenFleetStudio('carrier')}
              >
                + Transportadora
              </button>
            </div>
          </div>
        </div>

        {displayMode === 'board' ? (
          <div className="pk-stack">
            {(fleetPill === 'all' || fleetPill === 'vehicles') && (
              <div className="pk-stack">
                <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--pk-navy)' }}>
                  🚛 Unidades Pesadas y Tractocamiones ({filteredVehicles.length})
                </div>
                <div className="pk-cards-showcase">
                  {filteredVehicles.map((v) => {
                    const stat = vehicleStats.get(v.id);
                    const tripsCount = stat?.tripsCount || 0;
                    const netSum = stat?.totalNetKg || 0;
                    return (
                      <PkTicketCard
                        key={v.id}
                        code={v.plate}
                        timeAgo={`Código ${v.code}`}
                        channelBadge={{ label: shortAxleBadge(v.axleConfig), tone: 'blue' }}
                        title={v.brand}
                        subtitle={v.axleConfig}
                        items={[
                          {
                            name: 'Tara Oficial Referencia',
                            amount: `${v.referenceTareKg.toLocaleString('es-CO')} kg`,
                          },
                          { name: 'Pesajes Registrados', amount: `${tripsCount} viajes` },
                          { name: 'Carga Neta Movilizada', amount: `${(netSum / 1000).toFixed(2)} t` },
                        ]}
                        statusPill={{ label: 'Habilitado para Báscula', tone: 'emerald' }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {(fleetPill === 'all' || fleetPill === 'drivers') && (
              <div className="pk-stack">
                <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--pk-navy)' }}>
                  🪪 Conductores Certificados ({filteredDrivers.length})
                </div>
                <div className="pk-cards-showcase">
                  {filteredDrivers.map((d) => (
                    <PkTicketCard
                      key={d.id}
                      code={d.code}
                      channelBadge={{ label: `Licencia ${d.licenseCategory}`, tone: 'emerald' }}
                      title={d.name}
                      subtitle={`Documento: ${d.docNumber}`}
                      metaLine={`📞 Contacto: ${d.phone || 'Sin teléfono registrado'}`}
                      statusPill={{ label: 'Conductor Activo', tone: 'blue' }}
                    />
                  ))}
                </div>
              </div>
            )}

            {(fleetPill === 'all' || fleetPill === 'carriers') && (
              <div className="pk-stack">
                <div style={{ fontSize: 15, fontWeight: 900, color: 'var(--pk-navy)' }}>
                  🏢 Empresas Transportadoras ({filteredCarriers.length})
                </div>
                <div className="pk-cards-showcase">
                  {filteredCarriers.map((c) => (
                    <PkTicketCard
                      key={c.id}
                      code={c.code}
                      channelBadge={{ label: c.city || 'Nacional', tone: 'amber' }}
                      title={c.name}
                      subtitle={`NIT: ${c.nit}`}
                      metaLine={`📞 Central: ${c.phone || '—'}`}
                      statusPill={{ label: 'Transportadora Aliada', tone: 'slate' }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <FlotaTablesView
            vehicles={filteredVehicles}
            drivers={filteredDrivers}
            carriers={filteredCarriers}
          />
        )}
      </div>
    </ModuleGate>
  );
};
