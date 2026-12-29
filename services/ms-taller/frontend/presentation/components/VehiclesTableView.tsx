import React from 'react';
import type { Vehicle, WorkOrder } from '../../domain/models';
import { evaluateSoatStatus } from '../../domain/rules';

interface VehiclesTableViewProps {
  vehicles: readonly Vehicle[];
  orders: readonly WorkOrder[];
  busy: boolean;
  onRequestDeleteVehicle: (vehicle: Vehicle) => void;
}

export const VehiclesTableView: React.FC<VehiclesTableViewProps> = ({
  vehicles,
  orders,
  busy,
  onRequestDeleteVehicle,
}) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">📖 Historial Técnico por Placa</div>
    </div>
    <div className="pk-card-body">
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Placa</th>
              <th>Marca y Línea</th>
              <th>Clase</th>
              <th>Propietario</th>
              <th>Kilometraje Actual</th>
              <th>Próximo Aceite</th>
              <th>Vigencia SOAT</th>
              <th>Órdenes</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {vehicles.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 24 }}>
                  No se encontraron vehículos registrados con ese criterio.
                </td>
              </tr>
            ) : (
              vehicles.map((v) => {
                const count = orders.filter((o) => o.vehicleId === v.id || o.plate === v.plate).length;
                const soatInfo = evaluateSoatStatus(v.soatExpiry);
                return (
                  <tr key={v.id}>
                    <td style={{ fontWeight: 800 }}>{v.plate}</td>
                    <td>{v.brand}</td>
                    <td>{v.vehicleType}</td>
                    <td>{v.customerName}</td>
                    <td>{v.currentKm.toLocaleString('es-CO')} km</td>
                    <td style={{ color: 'var(--pk-amber)', fontWeight: 700 }}>
                      {v.nextOilKm.toLocaleString('es-CO')} km
                    </td>
                    <td>
                      <span className={`pk-badge pk-badge-${soatInfo.tone}`}>{soatInfo.label}</span>
                    </td>
                    <td>{count}</td>
                    <td>
                      <button
                        type="button"
                        className="pk-btn pk-btn-danger pk-btn-sm"
                        disabled={busy}
                        onClick={() => onRequestDeleteVehicle(v)}
                      >
                        Eliminar
                      </button>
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
