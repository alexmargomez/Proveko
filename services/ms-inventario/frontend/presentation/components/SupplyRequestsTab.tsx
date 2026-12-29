import React, { useMemo, useState } from 'react';
import { PkKanbanBoard, PkLiveHeader, PkTicketCard } from '@platform/ui-sdk';
import { DisplayMode, SupplyRequest } from '../../domain/models';
import { filterRequests, isPendingRequestStatus } from '../../domain/rules';

interface SupplyRequestsTabProps {
  requests: readonly SupplyRequest[];
  onOpenNewRequest: () => void;
}

export const SupplyRequestsTab: React.FC<SupplyRequestsTabProps> = ({
  requests,
  onOpenNewRequest,
}) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');
  const [pill, setPill] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const { totalPending, totalDone } = useMemo(() => {
    let pending = 0;
    for (const r of requests) {
      if (isPendingRequestStatus(r.status)) pending += 1;
    }
    return { totalPending: pending, totalDone: requests.length - pending };
  }, [requests]);

  const filteredRequests = useMemo(
    () => filterRequests(requests, pill, search),
    [requests, pill, search]
  );

  const openRequests = useMemo(
    () => filteredRequests.filter((r) => isPendingRequestStatus(r.status)),
    [filteredRequests]
  );

  const doneRequests = useMemo(
    () => filteredRequests.filter((r) => !isPendingRequestStatus(r.status)),
    [filteredRequests]
  );

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Requisiciones Internas de Insumos"
        liveLabel="Despachos internos"
        subtitle="Solicitudes operativas de materiales por área funcional con trazabilidad de entrega."
        pills={[
          { key: 'ALL', label: 'Todas', count: requests.length },
          { key: 'PENDING', label: 'En Proceso / Pendientes', count: totalPending },
          { key: 'DONE', label: 'Atendidas', count: totalDone },
        ]}
        activePill={pill}
        onPillChange={setPill}
        displayMode={displayMode}
        onDisplayModeChange={setDisplayMode}
        boardLabel="🎛️ Tablero de Solicitudes"
        tableLabel="📋 Vista Tabla"
        primaryActionLabel="+ Nueva Solicitud"
        onPrimaryAction={onOpenNewRequest}
      />

      <div className="pk-card" style={{ overflow: 'visible' }}>
        <div
          className="pk-datatable-toolbar"
          style={{ borderBottom: displayMode === 'table' ? undefined : 'none' }}
        >
          <input
            type="search"
            className="pk-input pk-datatable-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔎 Filtrar requisición por consecutivo, área solicitante o insumo..."
          />
          <span className="pk-badge pk-badge-slate">{filteredRequests.length} solicitudes</span>
        </div>

        {displayMode === 'table' && (
          <div className="pk-card-body">
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Fecha</th>
                    <th>Área</th>
                    <th>Insumo</th>
                    <th className="num">Cantidad</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <strong>{r.code}</strong>
                      </td>
                      <td>{r.date}</td>
                      <td>{r.area}</td>
                      <td>{r.productName}</td>
                      <td className="num">{r.qty}</td>
                      <td>
                        <span className="pk-badge pk-badge-blue">{r.status}</span>
                      </td>
                    </tr>
                  ))}
                  {filteredRequests.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}
                      >
                        No existen requisiciones registradas para el filtro actual.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {displayMode === 'board' && (
        <PkKanbanBoard
          columns={[
            {
              key: 'req_open',
              title: 'Solicitudes Registradas / En Alistamiento',
              dotColor: 'amber',
              count: openRequests.length,
              emptyText: 'Sin requisiciones pendientes de alistamiento',
              children: openRequests.map((r) => (
                <PkTicketCard
                  key={r.id}
                  code={r.code}
                  timeAgo={r.date}
                  channelBadge={{ label: r.area, tone: 'amber' }}
                  title={r.productName}
                  items={[{ qty: r.qty, name: r.productName }]}
                  highlightNote={r.notes || undefined}
                  statusPill={{ label: r.status || 'Solicitada', tone: 'amber' }}
                />
              )),
            },
            {
              key: 'req_dispatched',
              title: 'Despachadas / Procesadas en Almacén',
              dotColor: 'emerald',
              count: doneRequests.length,
              emptyText: 'Sin requisiciones procesadas en este filtro',
              children: doneRequests.map((r) => (
                <PkTicketCard
                  key={r.id}
                  code={r.code}
                  timeAgo={r.date}
                  channelBadge={{ label: r.area, tone: 'emerald' }}
                  title={r.productName}
                  items={[{ qty: r.qty, name: r.productName }]}
                  highlightNote={r.notes || undefined}
                  statusPill={{ label: r.status || 'Atendida', tone: 'emerald' }}
                />
              )),
            },
          ]}
        />
      )}
    </div>
  );
};
