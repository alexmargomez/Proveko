import React from 'react';
import { PkProgressBar, PkTicketCard } from '@platform/ui-sdk';
import type { Vehicle, WorkOrder } from '../../domain/models';
import { evaluateSoatStatus, evaluateVehicleOilHealth } from '../../domain/rules';

interface VehiclesBoardViewProps {
  vehicles: readonly Vehicle[];
  orders: readonly WorkOrder[];
  canCreateOrder: boolean;
  busy: boolean;
  onCreateOrderForVehicle: (vehicle: Vehicle) => void;
  onRequestDeleteVehicle: (vehicle: Vehicle) => void;
}

export const VehiclesBoardView: React.FC<VehiclesBoardViewProps> = ({
  vehicles,
  orders,
  canCreateOrder,
  busy,
  onCreateOrderForVehicle,
  onRequestDeleteVehicle,
}) => (
  <div className="pk-cards-showcase">
    {vehicles.map((v) => {
      const orderCount = orders.filter((o) => o.vehicleId === v.id || o.plate === v.plate).length;
      const soatInfo = evaluateSoatStatus(v.soatExpiry);
      const { kmRemaining, oilLifePct, oilTone } = evaluateVehicleOilHealth(v);

      return (
        <PkTicketCard
          key={v.id}
          code={v.plate}
          timeAgo={`${orderCount} orden(es) en historial`}
          channelBadge={{ label: v.vehicleType, tone: 'blue' }}
          title={v.brand}
          subtitle={`👤 Titular: ${v.customerName}`}
          items={[
            { name: 'Odómetro registrado', amount: `${v.currentKm.toLocaleString('es-CO')} km` },
            { name: 'Próximo cambio aceite', amount: `${v.nextOilKm.toLocaleString('es-CO')} km` },
          ]}
          extraBody={
            <PkProgressBar
              label="Vida útil estimada de aceite"
              valueLabel={`${kmRemaining.toLocaleString('es-CO')} km restantes`}
              pct={oilLifePct}
              tone={oilTone}
            />
          }
          statusPill={{ label: soatInfo.label, tone: soatInfo.tone }}
          primaryAction={
            canCreateOrder
              ? {
                  label: '🔧 Crear Orden a esta Placa',
                  tone: 'navy',
                  onClick: () => onCreateOrderForVehicle(v),
                }
              : undefined
          }
          secondaryActions={
            <button
              type="button"
              className="pk-btn pk-btn-danger pk-btn-sm"
              disabled={busy}
              onClick={() => onRequestDeleteVehicle(v)}
            >
              🗑️ Eliminar Placa
            </button>
          }
        />
      );
    })}
  </div>
);
