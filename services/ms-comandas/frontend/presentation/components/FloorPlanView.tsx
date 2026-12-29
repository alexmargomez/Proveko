import React from 'react';
import { PkProcessNodes, PkTicketCard, formatCop } from '@platform/ui-sdk';
import type { DiningTable, OrderChannel, OrderStage } from '../../domain/models';
import {
  buildOrderProcessSteps,
  channelBadgeFor,
  formatOpenedElapsed,
  resolveChannel,
  resolveStage,
} from '../../domain/rules';

interface FloorPlanViewProps {
  physicalTables: DiningTable[];
  filteredFloorTables: DiningTable[];
  nonTableOrders: DiningTable[];
  floorZoneList: string[];
  floorZonePill: string;
  onFloorZonePillChange: (zone: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  busy: boolean;
  onSelectTable: (tableId: string) => void;
  onStageChange: (tbl: DiningTable, nextStage: OrderStage) => void;
  onOpenOrderStudio: (preset?: { channel?: OrderChannel; table?: DiningTable }) => void;
}

export const FloorPlanView: React.FC<FloorPlanViewProps> = ({
  physicalTables,
  filteredFloorTables,
  nonTableOrders,
  floorZoneList,
  floorZonePill,
  onFloorZonePillChange,
  searchQuery,
  onSearchChange,
  busy,
  onSelectTable,
  onStageChange,
  onOpenOrderStudio,
}) => (
  <div className="pk-stack">
    <div className="pk-card">
      <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div className="pk-pill-tabs" role="tablist" aria-label="Ambientes del restaurante">
          {floorZoneList.map((zone) => {
            const active = floorZonePill === zone;
            const zoneCount =
              zone === 'Todas las Zonas'
                ? physicalTables.length
                : physicalTables.filter((t) => t.zone === zone).length;
            return (
              <button
                key={zone}
                type="button"
                role="tab"
                aria-selected={active}
                className={`pk-pill-tab${active ? ' active' : ''}`}
                onClick={() => onFloorZonePillChange(zone)}
              >
                <span>{zone}</span>
                <span className="pk-pill-tab-count">{zoneCount}</span>
              </button>
            );
          })}
        </div>

        <div className="pk-row-actions">
          <input
            className="pk-input"
            style={{ minWidth: 'min(100%, 230px)' }}
            placeholder="Buscar mesa o mesero..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      <div className="pk-card-body">
        {filteredFloorTables.length === 0 ? (
          <div className="pk-kanban-empty">
            No hay mesas registradas en este ambiente. Ve a la pestaña &quot;Mesas y Ambientes&quot; o crea una comanda para agregarlas.
          </div>
        ) : (
          <div className="pk-cards-showcase">
            {filteredFloorTables.map((tbl) => {
              const stg = resolveStage(tbl);
              const isFree = stg === 'LIBRE';
              const dotBg = isFree
                ? '#10b981'
                : stg === 'NUEVA'
                ? '#f59e0b'
                : stg === 'PREPARANDO'
                ? '#2563eb'
                : stg === 'LISTA'
                ? '#8b5cf6'
                : '#059669';

              const stageLabel = isFree
                ? 'Disponible'
                : stg === 'NUEVA'
                ? 'Comanda Nueva'
                : stg === 'PREPARANDO'
                ? 'En Cocina'
                : stg === 'LISTA'
                ? 'Lista p/ Servir'
                : 'Servida en Mesa';

              const pillTone = isFree
                ? 'emerald'
                : stg === 'NUEVA'
                ? 'amber'
                : stg === 'PREPARANDO'
                ? 'blue'
                : stg === 'LISTA'
                ? 'purple'
                : 'emerald';

              return (
                <div
                  key={tbl.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectTable(tbl.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectTable(tbl.id);
                    }
                  }}
                  className="pk-ticket-card"
                  style={{
                    cursor: 'pointer',
                    background: isFree ? '#f8fafc' : '#ffffff',
                  }}
                >
                  <div className="pk-ticket-top">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 999,
                          background: dotBg,
                          boxShadow: `0 0 0 3px ${dotBg}22`,
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <div className="pk-ticket-code">{tbl.name}</div>
                        <div className="pk-ticket-time">{tbl.zone}</div>
                      </div>
                    </div>

                    <span className={`pk-ticket-status-pill ${pillTone}`}>
                      {tbl.orderCode ? `${tbl.orderCode} · ${stageLabel}` : stageLabel}
                    </span>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 12.5,
                      color: '#475569',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span>
                      {tbl.guests && tbl.guests > 0 ? `${tbl.guests} puestos` : '4 puestos'}
                    </span>
                    <span>{tbl.waiter || 'Mesero Turno'}</span>
                  </div>

                  {tbl.customerName && (
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--pk-navy)' }}>
                      {tbl.customerName}
                    </div>
                  )}

                  {!isFree && (
                    <div style={{ padding: '4px 0' }} onClick={(e) => e.stopPropagation()}>
                      <PkProcessNodes
                        compact
                        steps={buildOrderProcessSteps(stg, (target) => onStageChange(tbl, target))}
                      />
                    </div>
                  )}

                  <div className="pk-ticket-total-row">
                    <span>
                      {isFree
                        ? 'Clic para abrir comanda'
                        : `${(tbl.items || []).length} ítem(s) · Ver detalle`}
                    </span>
                    <span>{formatCop(tbl.total)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>

    {nonTableOrders.length > 0 && (
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">
            Domicilios y Pedidos Para Llevar Activos ({nonTableOrders.length})
          </div>
          <div className="pk-row-actions">
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={() => onOpenOrderStudio({ channel: 'DOMICILIO' })}
            >
              + Domicilio
            </button>
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={() => onOpenOrderStudio({ channel: 'PARA_LLEVAR' })}
            >
              + Para Llevar
            </button>
          </div>
        </div>
        <div className="pk-card-body">
          <div className="pk-cards-showcase">
            {nonTableOrders.map((ord) => {
              const ch = resolveChannel(ord);
              const stg = resolveStage(ord);
              const badge = channelBadgeFor(ch);
              return (
                <div
                  key={ord.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => onSelectTable(ord.id)}
                >
                  <PkTicketCard
                    code={ord.orderCode || `#${ord.id.toUpperCase()}`}
                    timeAgo={formatOpenedElapsed(ord.openedAt)}
                    channelBadge={badge}
                    title={ord.customerName || ord.name}
                    subtitle={`${ord.customerPhone ? `${ord.customerPhone} · ` : ''}${
                      ord.waiter || 'Despacho'
                    }`}
                    metaLine={ord.deliveryAddress || ord.zone}
                    items={(ord.items || []).slice(0, 3).map((it) => ({
                      qty: it.qty,
                      name: it.name,
                      amount: formatCop(it.qty * it.price),
                    }))}
                    totalLabel="TOTAL CUENTA"
                    totalValue={formatCop(ord.total)}
                    processNodes={buildOrderProcessSteps(stg, (next) => onStageChange(ord, next))}
                    primaryAction={{
                      label: 'Ver Cuenta / Facturar',
                      tone: 'blue',
                      disabled: busy,
                      onClick: () => onSelectTable(ord.id),
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    )}
  </div>
);
