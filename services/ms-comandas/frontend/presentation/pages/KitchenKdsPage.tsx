import React from 'react';
import {
  PkKanbanBoard,
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  PkTicketCard,
} from '@platform/ui-sdk';
import { buildComandaPrintPayload } from '../../domain/documents';
import type { ChannelPillKey, DiningTable, OrderStage } from '../../domain/models';
import {
  channelBadgeFor,
  formatOpenedElapsed,
  resolveChannel,
  resolveStage,
} from '../../domain/rules';

interface KitchenKdsPageProps {
  channelFilter: ChannelPillKey;
  onChannelFilterChange: (next: ChannelPillKey) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  busy: boolean;
  onRefresh: () => void;
  countsByChannel: { all: number; mesa: number; domicilio: number; llevar: number };
  filteredActiveOrders: DiningTable[];
  kanbanBuckets: {
    nuevas: DiningTable[];
    preparando: DiningTable[];
    listas: DiningTable[];
    entregadas: DiningTable[];
  };
  onStageChange: (tbl: DiningTable, nextStage: OrderStage) => void;
}

export const KitchenKdsPage: React.FC<KitchenKdsPageProps> = ({
  channelFilter,
  onChannelFilterChange,
  searchQuery,
  onSearchChange,
  busy,
  onRefresh,
  countsByChannel,
  filteredActiveOrders,
  kanbanBuckets,
  onStageChange,
}) => {
  const totalKitchenUnits = filteredActiveOrders
    .filter((o) => resolveStage(o) !== 'ENTREGADA')
    .reduce((acc, o) => acc + (o.items || []).reduce((s, it) => s + it.qty, 0), 0);

  const renderKitchenTicketCard = (tbl: DiningTable) => {
    const ch = resolveChannel(tbl);
    const stg = resolveStage(tbl);
    const code = tbl.orderCode || `#${tbl.id.toUpperCase()}`;
    const timeAgo = formatOpenedElapsed(tbl.openedAt);
    const badge = channelBadgeFor(ch);

    const title =
      ch === 'MESA'
        ? tbl.customerName
          ? `${tbl.name} · ${tbl.customerName}`
          : tbl.name
        : tbl.customerName || tbl.name;

    const subtitle =
      ch === 'MESA'
        ? `${tbl.waiter || 'Mesero Turno'} · ${tbl.zone}`
        : `${tbl.waiter || 'Despacho'} · ${
            ch === 'DOMICILIO' ? 'Empaque domicilio' : 'Empaque mostrador'
          }`;

    const metaLine =
      ch === 'DOMICILIO'
        ? `Destino: ${tbl.deliveryAddress || 'Dirección registrada'}`
        : ch === 'PARA_LLEVAR'
        ? tbl.deliveryAddress || 'Retiro en mostrador principal'
        : tbl.guests && tbl.guests > 0
        ? `${tbl.guests} comensales`
        : 'Servicio en salón';

    const notesList = (tbl.items || [])
      .filter((it) => it.note && it.note.trim() !== '')
      .map((it) => ((tbl.items || []).length > 1 ? `${it.name}: ${it.note}` : it.note));
    const highlightNote = notesList.length > 0 ? notesList.join(' · ') : undefined;
    const totalUnits = (tbl.items || []).reduce((acc, it) => acc + it.qty, 0);

    let statusPill: { label: string; tone: 'amber' | 'blue' | 'purple' | 'emerald' } = {
      label: 'Recibida en cocina',
      tone: 'amber',
    };
    let primaryAction:
      | {
          label: string;
          tone: 'coral' | 'blue' | 'purple' | 'emerald';
          onClick: () => void;
          disabled?: boolean;
        }
      | undefined = {
      label: 'Aceptar y preparar',
      tone: 'coral',
      onClick: () => onStageChange(tbl, 'PREPARANDO'),
      disabled: busy,
    };

    if (stg === 'PREPARANDO') {
      statusPill = { label: 'En fogones / barra', tone: 'blue' };
      primaryAction = {
        label: 'Marcar pedido listo',
        tone: 'blue',
        onClick: () => onStageChange(tbl, 'LISTA'),
        disabled: busy,
      };
    } else if (stg === 'LISTA') {
      statusPill = { label: 'Lista en pasaplatos', tone: 'purple' };
      primaryAction = {
        label: 'Despachar pedido',
        tone: 'purple',
        onClick: () => onStageChange(tbl, 'ENTREGADA'),
        disabled: busy,
      };
    } else if (stg === 'ENTREGADA') {
      statusPill = { label: 'Despachada', tone: 'emerald' };
      primaryAction = undefined;
    }

    return (
      <PkTicketCard
        key={tbl.id}
        code={code}
        timeAgo={timeAgo}
        channelBadge={badge}
        title={title}
        subtitle={subtitle}
        metaLine={metaLine}
        items={(tbl.items || []).map((it) => ({
          qty: it.qty,
          name: it.note ? `${it.name} (${it.note})` : it.name,
        }))}
        highlightNote={highlightNote}
        totalLabel="UNIDADES A PREPARAR"
        totalValue={`${totalUnits} plato(s)`}
        statusPill={statusPill}
        primaryAction={primaryAction}
        secondaryActions={
          <PkPrintButton label="Tirilla Cocina" payload={buildComandaPrintPayload(tbl, true)} />
        }
      />
    );
  };

  return (
    <>
      <PkLiveHeader
        title="Pantalla Cocina y Barra (KDS)"
        liveLabel="En vivo"
        subtitle="Monitor exclusivo de preparación gastronómica por orden de llegada, notas de cocción y despacho en pasaplatos."
        pills={[
          { key: 'ALL', label: 'Todas las Comandas', count: countsByChannel.all },
          { key: 'MESA', label: 'Salón', count: countsByChannel.mesa },
          { key: 'DOMICILIO', label: 'Domicilios', count: countsByChannel.domicilio },
          { key: 'PARA_LLEVAR', label: 'Para llevar', count: countsByChannel.llevar },
        ]}
        activePill={channelFilter}
        onPillChange={(k) => onChannelFilterChange(k as ChannelPillKey)}
        extraActions={
          <div className="pk-row-actions">
            <input
              className="pk-input"
              style={{ minWidth: 'min(100%, 240px)', minHeight: 38 }}
              placeholder="Buscar #comanda, plato o mesa..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              disabled={busy}
              onClick={onRefresh}
              title="Sincronizar monitor de cocina"
            >
              Actualizar
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Por Aceptar en Cocina', value: String(kanbanBuckets.nuevas.length), color: 'var(--pk-amber)' },
          { label: 'En Fogones y Barra', value: String(kanbanBuckets.preparando.length), color: 'var(--pk-primary)' },
          { label: 'Listas en Pasaplatos', value: String(kanbanBuckets.listas.length), color: '#6d28d9' },
          { label: 'Platos Pendientes de Salir', value: String(totalKitchenUnits), color: 'var(--pk-emerald)' },
        ]}
      />

      <PkKanbanBoard
        columns={[
          {
            key: 'NUEVA',
            title: '1. Nuevas Recibidas',
            dotColor: 'amber',
            count: kanbanBuckets.nuevas.length,
            emptyText: 'Sin comandas nuevas pendientes por aceptar',
            children: kanbanBuckets.nuevas.map(renderKitchenTicketCard),
          },
          {
            key: 'PREPARANDO',
            title: '2. En Fogones y Barra',
            dotColor: 'blue',
            count: kanbanBuckets.preparando.length,
            emptyText: 'Sin pedidos activos en preparación',
            children: kanbanBuckets.preparando.map(renderKitchenTicketCard),
          },
          {
            key: 'LISTA',
            title: '3. Listas en Pasaplatos',
            dotColor: 'purple',
            count: kanbanBuckets.listas.length,
            emptyText: 'Ningún pedido pendiente de recoger',
            children: kanbanBuckets.listas.map(renderKitchenTicketCard),
          },
          {
            key: 'ENTREGADA',
            title: '4. Despachadas en Turno',
            dotColor: 'emerald',
            count: kanbanBuckets.entregadas.length,
            emptyText: 'Aún no hay comandas despachadas en este filtro',
            children: kanbanBuckets.entregadas.map(renderKitchenTicketCard),
          },
        ]}
      />
    </>
  );
};
