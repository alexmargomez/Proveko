import React from 'react';
import { PkPrintButton, PkProcessNodes } from '@platform/ui-sdk';
import type { HeavyVehicle, ScaleTicket } from '../../domain/models';
import { buildTicketPrintPayload, shortAxleBadge } from '../../domain/rules';

export interface TicketsTableViewProps {
  readonly tickets: readonly ScaleTicket[];
  readonly vehicleMap: ReadonlyMap<string, HeavyVehicle>;
  readonly dualSignatureEnabled: boolean;
}

export const TicketsTableView: React.FC<TicketsTableViewProps> = ({
  tickets,
  vehicleMap,
  dualSignatureEnabled,
}) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">🧾 Libro Oficial de Tiquetes de Báscula ({tickets.length})</div>
    </div>
    <div className="pk-card-body">
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Tiquete</th>
              <th>Placa / Ejes / Conductor</th>
              <th>Transportadora</th>
              <th>Carga / Ruta</th>
              <th className="pk-num">Bruto (kg)</th>
              <th className="pk-num">Tara (kg)</th>
              <th className="pk-num">Neto (kg)</th>
              <th>Etapa</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {tickets.length === 0 ? (
              <tr>
                <td colSpan={9} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                  Sin tiquetes para el criterio seleccionado.
                </td>
              </tr>
            ) : (
              tickets.map((tk) => {
                const veh = vehicleMap.get(tk.vehicleId) || vehicleMap.get(tk.plate);
                return (
                  <tr key={tk.id}>
                    <td>
                      <div style={{ fontWeight: 800 }}>#TIQ-{tk.id}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{tk.date}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 800 }}>
                        {tk.plate}{' '}
                        <span className="pk-badge pk-badge-blue">{shortAxleBadge(veh?.axleConfig)}</span>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#475569' }}>{tk.driverName}</div>
                    </td>
                    <td>{tk.carrierName}</td>
                    <td>{tk.cargoDesc}</td>
                    <td className="pk-num">{tk.grossKg.toLocaleString('es-CO')}</td>
                    <td className="pk-num">{tk.tareKg.toLocaleString('es-CO')}</td>
                    <td className="pk-num" style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                      {tk.netKg.toLocaleString('es-CO')} kg
                    </td>
                    <td>
                      <PkProcessNodes
                        compact
                        steps={[
                          { step: 1, label: 'Bruto', status: 'done' },
                          { step: 2, label: 'Destare', status: 'done' },
                          { step: 3, label: 'Oficial', status: 'done' },
                        ]}
                      />
                    </td>
                    <td>
                      <PkPrintButton
                        label="🖨️ Tiquete"
                        payload={buildTicketPrintPayload(tk, dualSignatureEnabled)}
                      />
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
