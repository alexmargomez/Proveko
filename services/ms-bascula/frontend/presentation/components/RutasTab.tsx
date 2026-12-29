import React, { useMemo, useState } from 'react';
import {
  ModuleGate,
  PkDistributionStrip,
  PkLiveHeader,
  PkProgressBar,
  PkTicketCard,
} from '@platform/ui-sdk';
import { ROUTE_COLORS, type CargoRoute, type DisplayMode, type ScaleTicket } from '../../domain/models';
import { buildRouteStatsMap, filterRoutes } from '../../domain/rules';

export interface RutasTabProps {
  readonly routes: readonly CargoRoute[];
  readonly tickets: readonly ScaleTicket[];
  readonly totalNetDispatchedKg: number;
  readonly onOpenRouteStudio: () => void;
  readonly onExportCsv: () => void;
}

export const RutasTab: React.FC<RutasTabProps> = ({
  routes,
  tickets,
  totalNetDispatchedKg,
  onOpenRouteStudio,
  onExportCsv,
}) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');
  const [routeSearch, setRouteSearch] = useState('');

  const filteredRoutes = useMemo(() => filterRoutes(routes, routeSearch), [routes, routeSearch]);
  const routeStats = useMemo(() => buildRouteStatsMap(tickets), [tickets]);

  return (
    <ModuleGate module="rutas_manifiestos">
      <div className="pk-stack">
        <PkLiveHeader
          title="Corredores Logísticos, Materiales y Manifiestos"
          liveLabel="Despachos activos"
          subtitle="Trazabilidad volumétrica de carga a granel, orígenes, destinos portuarios y tonelaje neto movilizado."
          displayMode={displayMode}
          onDisplayModeChange={setDisplayMode}
          boardLabel="🎛️ Tarjetas de Corredor"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Nueva Ruta / Carga"
          onPrimaryAction={onOpenRouteStudio}
          extraActions={
            <button type="button" className="pk-btn pk-btn-outline" onClick={onExportCsv}>
              📥 Exportar Rutas CSV
            </button>
          }
        />

        {routes.length > 0 && (
          <PkDistributionStrip
            title="Participación de Tonelaje Neto por Corredor / Material"
            segments={routes.map((r, idx) => {
              const sumKg = routeStats.get(r.id)?.totalNetKg || 0;
              return {
                label: `${r.code} · ${r.description}`,
                value: Math.max(sumKg, 1),
                displayValue: `${(sumKg / 1000).toFixed(2)} t`,
                color: ROUTE_COLORS[idx % ROUTE_COLORS.length],
              };
            })}
          />
        )}

        <div className="pk-card">
          <div className="pk-datatable-toolbar" style={{ borderBottom: 'none' }}>
            <input
              className="pk-input pk-datatable-search"
              placeholder="🔎 Buscar corredor por código, material, origen o destino..."
              value={routeSearch}
              onChange={(e) => setRouteSearch(e.target.value)}
            />
            <span className="pk-badge pk-badge-slate">{filteredRoutes.length} corredores</span>
          </div>
        </div>

        {displayMode === 'board' ? (
          <div className="pk-cards-showcase">
            {filteredRoutes.map((r) => {
              const stat = routeStats.get(r.id);
              const tripsCount = stat?.tripsCount || 0;
              const sumKg = stat?.totalNetKg || 0;
              const sharePct = totalNetDispatchedKg > 0 ? (sumKg / totalNetDispatchedKg) * 100 : 0;
              return (
                <PkTicketCard
                  key={r.id}
                  code={r.code}
                  channelBadge={{ label: `${tripsCount} despachos`, tone: 'emerald' }}
                  title={r.description}
                  subtitle={`${r.origin || 'Planta Base'} ➔ ${r.destination || 'Destino Nacional'}`}
                  extraBody={
                    <PkProgressBar
                      label="Participación sobre carga total"
                      valueLabel={`${sharePct.toFixed(1)}%`}
                      pct={sharePct}
                      tone="emerald"
                    />
                  }
                  totalLabel="NETO MOVILIZADO"
                  totalValue={`${sumKg.toLocaleString('es-CO')} kg (${(sumKg / 1000).toFixed(2)} t)`}
                  statusPill={{ label: 'Corredor Habilitado', tone: 'blue' }}
                />
              );
            })}
          </div>
        ) : (
          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">📦 Consolidado de Despachos por Ruta y Tipo de Carga</div>
            </div>
            <div className="pk-card-body">
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Descripción Carga / Producto</th>
                      <th>Origen</th>
                      <th>Destino</th>
                      <th className="pk-num">Despachos</th>
                      <th className="pk-num">Total Neto Despachado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRoutes.map((r) => {
                      const stat = routeStats.get(r.id);
                      const tripsCount = stat?.tripsCount || 0;
                      const sumKg = stat?.totalNetKg || 0;
                      return (
                        <tr key={r.id}>
                          <td style={{ fontWeight: 800 }}>{r.code}</td>
                          <td style={{ fontWeight: 700 }}>{r.description}</td>
                          <td>{r.origin || '—'}</td>
                          <td>{r.destination || '—'}</td>
                          <td className="pk-num">{tripsCount}</td>
                          <td className="pk-num" style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                            {sumKg.toLocaleString('es-CO')} kg
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModuleGate>
  );
};
