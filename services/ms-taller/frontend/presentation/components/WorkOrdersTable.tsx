import React from 'react';
import { FeatureGate, PkPrintButton, PkProcessNodes, formatCop } from '@platform/ui-sdk';
import { buildOrderPrintPayload } from '../../domain/documents';
import type { ProcessSubStage, WorkOrder } from '../../domain/models';
import { buildOrderProcessSteps, resolveOrderBay } from '../../domain/rules';

interface WorkOrdersTableProps {
  orders: readonly WorkOrder[];
  processSubStage: Readonly<Record<string, ProcessSubStage>>;
  busy: boolean;
  onAdvanceStage: (order: WorkOrder, status: string, nextSubStage?: ProcessSubStage) => void;
  onMoveDiagToRepair: (order: WorkOrder) => void;
  onSendOrderToPos: (order: WorkOrder) => void;
}

export const WorkOrdersTable: React.FC<WorkOrdersTableProps> = ({
  orders,
  processSubStage,
  busy,
  onAdvanceStage,
  onMoveDiagToRepair,
  onSendOrderToPos,
}) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">📋 Consolidado Tabular de Órdenes de Servicio</div>
    </div>
    <div className="pk-card-body">
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Orden</th>
              <th>Vehículo / Placa</th>
              <th>Cliente</th>
              <th>Servicio y Diagnóstico</th>
              <th>Técnico</th>
              <th>Trazabilidad</th>
              <th>Estimado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 24 }}>
                  No se encontraron órdenes de trabajo con los criterios actuales.
                </td>
              </tr>
            ) : (
              orders.map((ord) => {
                const bay = resolveOrderBay(ord, processSubStage);
                return (
                  <tr key={ord.id}>
                    <td>
                      <div style={{ fontWeight: 800 }}>{ord.id}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{ord.createdAt}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 800 }}>{ord.plate}</div>
                      <div style={{ fontSize: 11.5, color: '#475569' }}>{ord.vehicleBrand}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                        {ord.currentKm.toLocaleString('es-CO')} km
                      </div>
                    </td>
                    <td>{ord.customerName}</td>
                    <td>
                      <div>{ord.serviceDesc}</div>
                      <FeatureGate module="tablero_ordenes" feature="alerta_cambio_aceite">
                        <div style={{ fontSize: 11, color: 'var(--pk-amber)', fontWeight: 700, marginTop: 2 }}>
                          🛢️ Próx. aceite: {ord.nextOilKm.toLocaleString('es-CO')} km
                        </div>
                      </FeatureGate>
                    </td>
                    <td>{ord.workerName || 'Taller General'}</td>
                    <td style={{ minWidth: 230 }}>
                      <PkProcessNodes steps={buildOrderProcessSteps(ord, processSubStage)} compact />
                    </td>
                    <td style={{ fontWeight: 800 }}>{formatCop(ord.totalEstimated)}</td>
                    <td>
                      <div className="pk-row-actions">
                        {ord.status === 'Recibido' && (
                          <button
                            type="button"
                            className="pk-btn pk-btn-outline pk-btn-sm"
                            disabled={busy}
                            onClick={() => onAdvanceStage(ord, 'En Proceso', 'diagnostico')}
                          >
                            🔎 Diagnóstico
                          </button>
                        )}
                        {ord.status === 'En Proceso' && bay === 'diagnostico' && (
                          <button
                            type="button"
                            className="pk-btn pk-btn-outline pk-btn-sm"
                            disabled={busy}
                            onClick={() => onMoveDiagToRepair(ord)}
                          >
                            🔧 A Reparación
                          </button>
                        )}
                        {ord.status === 'En Proceso' && bay === 'reparacion' && (
                          <button
                            type="button"
                            className="pk-btn pk-btn-amber pk-btn-sm"
                            disabled={busy}
                            onClick={() => onAdvanceStage(ord, 'Listo')}
                          >
                            ✓ Marcar Lista
                          </button>
                        )}
                        {ord.status !== 'Entregado' && (
                          <button
                            type="button"
                            className="pk-btn pk-btn-emerald pk-btn-sm"
                            disabled={busy}
                            onClick={() => onSendOrderToPos(ord)}
                          >
                            💵 Facturar POS
                          </button>
                        )}
                        <PkPrintButton label="🖨️ Orden" payload={buildOrderPrintPayload(ord)} />
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
