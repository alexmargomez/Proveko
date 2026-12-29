import React from 'react';
import { PkModal, PkPrintButton, PkProcessNodes, formatCop } from '@platform/ui-sdk';
import { buildOrderPrintPayload } from '../../domain/documents';
import type { ProcessSubStage, WorkOrder } from '../../domain/models';
import { buildOrderProcessSteps } from '../../domain/rules';

interface OrderDetailModalProps {
  order: WorkOrder | null;
  processSubStage: Readonly<Record<string, ProcessSubStage>>;
  onClose: () => void;
  onSendOrderToPos: (order: WorkOrder) => void;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  processSubStage,
  onClose,
  onSendOrderToPos,
}) => (
  <PkModal
    open={Boolean(order)}
    title={order ? `Ficha Técnica de Orden #${order.id}` : 'Detalle de Orden'}
    onClose={onClose}
    maxWidth={680}
  >
    {order && (
      <div className="pk-stack">
        <PkProcessNodes steps={buildOrderProcessSteps(order, processSubStage)} />
        <div className="pk-grid-2">
          <div className="pk-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: 'var(--pk-muted)', fontWeight: 800 }}>VEHÍCULO Y PLACA</div>
            <div style={{ fontSize: 16, fontWeight: 900, marginTop: 4 }}>
              {order.plate} — {order.vehicleBrand}
            </div>
            <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4 }}>
              Ingreso: {order.currentKm.toLocaleString('es-CO')} km · Próx. aceite:{' '}
              {order.nextOilKm.toLocaleString('es-CO')} km
            </div>
          </div>
          <div className="pk-card" style={{ padding: 14 }}>
            <div style={{ fontSize: 11, color: 'var(--pk-muted)', fontWeight: 800 }}>CLIENTE Y ESPECIALISTA</div>
            <div style={{ fontSize: 15, fontWeight: 800, marginTop: 4 }}>{order.customerName}</div>
            <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4 }}>
              Técnico: {order.workerName || 'Taller General'} · {order.createdAt}
            </div>
          </div>
        </div>
        <div className="pk-card" style={{ padding: 14 }}>
          <div style={{ fontSize: 11, color: 'var(--pk-muted)', fontWeight: 800 }}>TRABAJOS Y DIAGNÓSTICO</div>
          <div style={{ fontSize: 13.5, marginTop: 6 }}>{order.serviceDesc}</div>
          <div style={{ fontSize: 17, fontWeight: 900, color: 'var(--pk-emerald)', marginTop: 10 }}>
            Total Estimado: {formatCop(order.totalEstimated)}
          </div>
        </div>
        <div className="pk-row-actions" style={{ justifyContent: 'flex-end' }}>
          <PkPrintButton label="🖨️ Imprimir Orden" payload={buildOrderPrintPayload(order)} />
          {order.status !== 'Entregado' && (
            <button
              type="button"
              className="pk-btn pk-btn-emerald"
              onClick={() => {
                const target = order;
                onClose();
                onSendOrderToPos(target);
              }}
            >
              💵 Facturar en POS
            </button>
          )}
        </div>
      </div>
    )}
  </PkModal>
);
