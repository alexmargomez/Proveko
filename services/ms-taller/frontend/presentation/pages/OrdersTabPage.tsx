import React, { useMemo, useState } from 'react';
import {
  ModuleGate,
  PkDistributionStrip,
  PkKanbanBoard,
  PkKpiRow,
  PkLiveHeader,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import { buildOrdersCsvExport } from '../../domain/documents';
import type { DisplayMode, ProcessSubStage, Vehicle, WorkOrder } from '../../domain/models';
import { computeBayCounts, filterWorkOrders, resolveOrderBay } from '../../domain/rules';
import { OrderDetailModal } from '../components/OrderDetailModal';
import { WorkOrderTicket } from '../components/WorkOrderTicket';
import { WorkOrdersTable } from '../components/WorkOrdersTable';

interface OrdersTabPageProps {
  orders: readonly WorkOrder[];
  vehicles: readonly Vehicle[];
  processSubStage: Readonly<Record<string, ProcessSubStage>>;
  busy: boolean;
  onOpenOrderStudio: () => void;
  onOpenNewVehicleModal: () => void;
  onAdvanceStage: (order: WorkOrder, status: string, nextSubStage?: ProcessSubStage) => void;
  onMoveDiagToRepair: (order: WorkOrder) => void;
  onSendOrderToPos: (order: WorkOrder) => void;
}

export const OrdersTabPage: React.FC<OrdersTabPageProps> = ({
  orders,
  vehicles,
  processSubStage,
  busy,
  onOpenOrderStudio,
  onOpenNewVehicleModal,
  onAdvanceStage,
  onMoveDiagToRepair,
  onSendOrderToPos,
}) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');
  const [stagePill, setStagePill] = useState('ALL');
  const [search, setSearch] = useState('');
  const [detailOrder, setDetailOrder] = useState<WorkOrder | null>(null);

  const activeOrders = useMemo(() => orders.filter((o) => o.status !== 'Entregado'), [orders]);
  const readyOrders = useMemo(() => orders.filter((o) => o.status === 'Listo'), [orders]);
  const estimatedPipeline = useMemo(
    () => activeOrders.reduce((acc, o) => acc + (o.totalEstimated || 0), 0),
    [activeOrders]
  );

  const bayCounts = useMemo(
    () => computeBayCounts(orders, processSubStage),
    [orders, processSubStage]
  );

  const filteredOrders = useMemo(
    () => filterWorkOrders(orders, stagePill, search, processSubStage),
    [orders, stagePill, search, processSubStage]
  );

  const kanbanRecepcion = filteredOrders.filter(
    (o) => o.status !== 'Entregado' && resolveOrderBay(o, processSubStage) === 'recepcion'
  );
  const kanbanDiagnostico = filteredOrders.filter(
    (o) => o.status !== 'Entregado' && resolveOrderBay(o, processSubStage) === 'diagnostico'
  );
  const kanbanReparacion = filteredOrders.filter(
    (o) => o.status !== 'Entregado' && resolveOrderBay(o, processSubStage) === 'reparacion'
  );
  const kanbanEntrega = filteredOrders.filter(
    (o) =>
      (o.status !== 'Entregado' && resolveOrderBay(o, processSubStage) === 'entrega') ||
      (stagePill === 'ENTREGADAS' && o.status === 'Entregado')
  );

  const handleExportOrdersCsv = () => {
    const csv = buildOrdersCsvExport(orders);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  };

  return (
    <ModuleGate module="tablero_ordenes">
      <div className="pk-stack">
        <PkKpiRow
          items={[
            { label: 'Órdenes Activas en Bahía', value: String(activeOrders.length), color: 'var(--pk-primary)' },
            { label: 'Listas para Facturar', value: String(readyOrders.length), color: 'var(--pk-emerald)' },
            { label: 'Valor en Proceso Taller', value: formatCop(estimatedPipeline), color: 'var(--pk-amber)' },
            { label: 'Flota Vinculada', value: `${vehicles.length} placas` },
          ]}
        />

        <PkDistributionStrip
          title="Ocupación Operativa de Bahías Automotrices"
          segments={[
            { label: 'Recepción', value: bayCounts.recepcion, displayValue: `${bayCounts.recepcion} veh.`, color: '#f59e0b' },
            { label: 'Diagnóstico', value: bayCounts.diagnostico, displayValue: `${bayCounts.diagnostico} veh.`, color: '#2563eb' },
            { label: 'En Reparación', value: bayCounts.reparacion, displayValue: `${bayCounts.reparacion} veh.`, color: '#7c3aed' },
            { label: 'Lista / Entrega', value: bayCounts.entrega, displayValue: `${bayCounts.entrega} veh.`, color: '#10b981' },
          ]}
        />

        <PkLiveHeader
          title="Centro Automotriz y Bahías"
          liveLabel="Taller en vivo"
          subtitle="Monitorea cada vehículo desde la recepción e inspección por escáner hasta la reparación y liquidación en Caja POS."
          displayMode={displayMode}
          onDisplayModeChange={setDisplayMode}
          boardLabel="🎛️ Bahías Kanban"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Nueva Orden de Trabajo"
          onPrimaryAction={onOpenOrderStudio}
          pills={[
            { key: 'ALL', label: 'Todas Activas', count: activeOrders.length },
            { key: 'recepcion', label: 'Recepción', count: bayCounts.recepcion },
            { key: 'diagnostico', label: 'Diagnóstico', count: bayCounts.diagnostico },
            { key: 'reparacion', label: 'En Reparación', count: bayCounts.reparacion },
            { key: 'entrega', label: 'Lista para Entrega', count: bayCounts.entrega },
            { key: 'ENTREGADAS', label: 'Historial Entregadas', count: bayCounts.entregadas },
          ]}
          activePill={stagePill}
          onPillChange={setStagePill}
          extraActions={
            <>
              <button type="button" className="pk-btn pk-btn-outline" onClick={onOpenNewVehicleModal}>
                + Nueva Placa
              </button>
              <button type="button" className="pk-btn pk-btn-outline" onClick={handleExportOrdersCsv}>
                📥 Exportar CSV
              </button>
            </>
          }
        />

        <div className="pk-card" style={{ padding: '12px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <input
              className="pk-input pk-datatable-search"
              style={{ flex: 1, minWidth: 'min(100%, 260px)' }}
              placeholder="🔎 Filtrar en vivo por placa, consecutivo OT, marca, titular, síntoma o especialista..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="pk-badge pk-badge-slate">{filteredOrders.length} órdenes visibles</span>
          </div>
        </div>

        {displayMode === 'board' ? (
          <PkKanbanBoard
            columns={[
              {
                key: 'recepcion',
                title: 'Recepción',
                dotColor: 'amber',
                count: kanbanRecepcion.length,
                emptyText: 'Sin vehículos pendientes en recepción',
                children: kanbanRecepcion.map((o) => (
                  <WorkOrderTicket
                    key={o.id}
                    order={o}
                    bay="recepcion"
                    processSubStage={processSubStage}
                    busy={busy}
                    onAdvanceStage={onAdvanceStage}
                    onMoveDiagToRepair={onMoveDiagToRepair}
                    onSendOrderToPos={onSendOrderToPos}
                    onOpenDetail={setDetailOrder}
                  />
                )),
              },
              {
                key: 'diagnostico',
                title: 'Diagnóstico',
                dotColor: 'blue',
                count: kanbanDiagnostico.length,
                emptyText: 'Bahía de escáner y diagnóstico despejada',
                children: kanbanDiagnostico.map((o) => (
                  <WorkOrderTicket
                    key={o.id}
                    order={o}
                    bay="diagnostico"
                    processSubStage={processSubStage}
                    busy={busy}
                    onAdvanceStage={onAdvanceStage}
                    onMoveDiagToRepair={onMoveDiagToRepair}
                    onSendOrderToPos={onSendOrderToPos}
                    onOpenDetail={setDetailOrder}
                  />
                )),
              },
              {
                key: 'reparacion',
                title: 'En Reparación',
                dotColor: 'purple',
                count: kanbanReparacion.length,
                emptyText: 'Sin intervenciones mecánicas activas',
                children: kanbanReparacion.map((o) => (
                  <WorkOrderTicket
                    key={o.id}
                    order={o}
                    bay="reparacion"
                    processSubStage={processSubStage}
                    busy={busy}
                    onAdvanceStage={onAdvanceStage}
                    onMoveDiagToRepair={onMoveDiagToRepair}
                    onSendOrderToPos={onSendOrderToPos}
                    onOpenDetail={setDetailOrder}
                  />
                )),
              },
              {
                key: 'entrega',
                title: 'Lista para Entrega',
                dotColor: 'emerald',
                count: kanbanEntrega.length,
                emptyText: 'Sin vehículos listos para facturar en POS',
                children: kanbanEntrega.map((o) => (
                  <WorkOrderTicket
                    key={o.id}
                    order={o}
                    bay="entrega"
                    processSubStage={processSubStage}
                    busy={busy}
                    onAdvanceStage={onAdvanceStage}
                    onMoveDiagToRepair={onMoveDiagToRepair}
                    onSendOrderToPos={onSendOrderToPos}
                    onOpenDetail={setDetailOrder}
                  />
                )),
              },
            ]}
          />
        ) : (
          <WorkOrdersTable
            orders={filteredOrders}
            processSubStage={processSubStage}
            busy={busy}
            onAdvanceStage={onAdvanceStage}
            onMoveDiagToRepair={onMoveDiagToRepair}
            onSendOrderToPos={onSendOrderToPos}
          />
        )}

        <OrderDetailModal
          order={detailOrder}
          processSubStage={processSubStage}
          onClose={() => setDetailOrder(null)}
          onSendOrderToPos={onSendOrderToPos}
        />
      </div>
    </ModuleGate>
  );
};
