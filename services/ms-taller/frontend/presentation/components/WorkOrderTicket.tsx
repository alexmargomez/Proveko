import React from 'react';
import { FeatureGate, PkPrintButton, PkTicketCard, formatCop } from '@platform/ui-sdk';
import { buildOrderPrintPayload } from '../../domain/documents';
import type { OrderBayKey, ProcessSubStage, WorkOrder } from '../../domain/models';
import { buildOrderProcessSteps } from '../../domain/rules';

interface WorkOrderTicketProps {
  order: WorkOrder;
  bay: OrderBayKey;
  processSubStage: Readonly<Record<string, ProcessSubStage>>;
  busy: boolean;
  onAdvanceStage: (order: WorkOrder, status: string, nextSubStage?: ProcessSubStage) => void;
  onMoveDiagToRepair: (order: WorkOrder) => void;
  onSendOrderToPos: (order: WorkOrder) => void;
  onOpenDetail: (order: WorkOrder) => void;
}

export const WorkOrderTicket: React.FC<WorkOrderTicketProps> = ({
  order,
  bay,
  processSubStage,
  busy,
  onAdvanceStage,
  onMoveDiagToRepair,
  onSendOrderToPos,
  onOpenDetail,
}) => {
  const isDelivered = order.status === 'Entregado';
  const laborPart = Math.round((order.totalEstimated || 0) * 0.45);
  const suppliesPart = Math.max(0, (order.totalEstimated || 0) - laborPart);

  const primaryAction = isDelivered
    ? undefined
    : bay === 'recepcion'
    ? {
        label: '🔎 Iniciar Diagnóstico',
        tone: 'coral' as const,
        disabled: busy,
        onClick: () => onAdvanceStage(order, 'En Proceso', 'diagnostico'),
      }
    : bay === 'diagnostico'
    ? {
        label: '🔧 Pasar a Reparación',
        tone: 'blue' as const,
        disabled: busy,
        onClick: () => onMoveDiagToRepair(order),
      }
    : bay === 'reparacion'
    ? {
        label: '✅ Control Final / Lista',
        tone: 'purple' as const,
        disabled: busy,
        onClick: () => onAdvanceStage(order, 'Listo'),
      }
    : {
        label: '💵 Facturar Orden en POS',
        tone: 'emerald' as const,
        disabled: busy,
        onClick: () => onSendOrderToPos(order),
      };

  const statusPill = isDelivered
    ? { label: 'Entregada al Cliente', tone: 'emerald' as const }
    : bay === 'recepcion'
    ? { label: 'Bahía de Recepción', tone: 'amber' as const }
    : bay === 'diagnostico'
    ? { label: 'En Escáner / Diagnóstico', tone: 'blue' as const }
    : bay === 'reparacion'
    ? { label: 'En Bahía Mecánica', tone: 'purple' as const }
    : { label: 'Lista para Entrega', tone: 'emerald' as const };

  return (
    <PkTicketCard
      code={`#${order.id}`}
      timeAgo={order.createdAt}
      channelBadge={{
        label: `🚘 ${order.plate}`,
        tone:
          bay === 'recepcion'
            ? 'amber'
            : bay === 'diagnostico'
            ? 'blue'
            : bay === 'reparacion'
            ? 'purple'
            : 'emerald',
      }}
      title={order.vehicleBrand}
      subtitle={`👤 ${order.customerName} · 🛣️ ${order.currentKm.toLocaleString('es-CO')} km`}
      metaLine={`👨‍🔧 Técnico: ${order.workerName || 'Taller General'}`}
      items={[
        { qty: 1, name: 'Mano de obra especializada', amount: formatCop(laborPart) },
        { qty: 1, name: 'Insumos / repuestos estimados', amount: formatCop(suppliesPart) },
      ]}
      highlightNote={order.serviceDesc}
      extraBody={
        <FeatureGate module="tablero_ordenes" feature="alerta_cambio_aceite">
          <div
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              color: '#b45309',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span>🛢️ Próximo cambio aceite:</span>
            <span>{order.nextOilKm.toLocaleString('es-CO')} km</span>
          </div>
        </FeatureGate>
      }
      totalLabel="ESTIMADO ORDEN"
      totalValue={formatCop(order.totalEstimated)}
      processNodes={buildOrderProcessSteps(order, processSubStage)}
      statusPill={statusPill}
      primaryAction={primaryAction}
      secondaryActions={
        <>
          <PkPrintButton label="🖨️ Orden" payload={buildOrderPrintPayload(order)} />
          <div style={{ display: 'flex', gap: 6 }}>
            {order.status === 'Listo' && (
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                disabled={busy}
                onClick={() => onAdvanceStage(order, 'Entregado')}
              >
                ✓ Entregado
              </button>
            )}
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={() => onOpenDetail(order)}
            >
              🔍 Ficha
            </button>
          </div>
        </>
      }
    />
  );
};
