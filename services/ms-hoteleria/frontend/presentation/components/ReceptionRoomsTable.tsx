import React from 'react';
import { FeatureGate, PkPrintButton, PkProcessNodes, formatCop } from '@platform/ui-sdk';
import { buildHotelStatementPayload } from '../../domain/documents';
import type { GuestOption, HotelRoom } from '../../domain/models';
import { buildRoomStayNodes, computeRoomTotals } from '../../domain/rules';

export interface ReceptionRoomsTableProps {
  readonly rooms: readonly HotelRoom[];
  readonly customers: readonly GuestOption[];
  readonly busy: boolean;
  readonly onCheckoutToPos: (room: HotelRoom) => void;
  readonly onOpenChargeModal: (room: HotelRoom) => void;
  readonly onOpenCheckInStudio: (roomId: string) => void;
}

export const ReceptionRoomsTable: React.FC<ReceptionRoomsTableProps> = ({
  rooms,
  customers,
  busy,
  onCheckoutToPos,
  onOpenChargeModal,
  onOpenCheckInStudio,
}) => {
  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">📋 Consolidado de Recepción y Cuentas de Huéspedes</div>
      </div>
      <div className="pk-card-body">
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Habitación</th>
                <th>Acomodación / Piso</th>
                <th>Huésped / Folio</th>
                <th>Ciclo de Estadía</th>
                <th>Tarifa / Noche</th>
                <th>Extras</th>
                <th>Saldo Total</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rooms.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 24 }}>
                    No se encontraron habitaciones para el criterio aplicado.
                  </td>
                </tr>
              ) : (
                rooms.map((rm) => {
                  const { occupied, stayNights, roomTotal } = computeRoomTotals(rm);

                  return (
                    <tr key={rm.id}>
                      <td style={{ fontWeight: 900 }}>{rm.roomNumber}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{rm.roomType}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>{rm.floor}</div>
                      </td>
                      <td>
                        {occupied ? (
                          <>
                            <div style={{ fontWeight: 700 }}>{rm.guestName}</div>
                            <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                              {rm.checkInCode} · {rm.checkInDate} ({stayNights}n)
                            </div>
                          </>
                        ) : (
                          <span className="pk-badge pk-badge-emerald">Disponible</span>
                        )}
                      </td>
                      <td style={{ minWidth: 210 }}>
                        {occupied ? (
                          <PkProcessNodes steps={buildRoomStayNodes(rm)} compact />
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--pk-muted)' }}>Sin huésped asignado</span>
                        )}
                      </td>
                      <td>{formatCop(rm.nightlyRate)}</td>
                      <td>{occupied ? formatCop(rm.extrasTotal || 0) : '—'}</td>
                      <td style={{ fontWeight: 800 }}>{formatCop(roomTotal)}</td>
                      <td>
                        <div className="pk-row-actions">
                          {occupied ? (
                            <>
                              <FeatureGate module="recepcion_habitaciones" feature="cargos_habitacion">
                                <button
                                  type="button"
                                  className="pk-btn pk-btn-outline pk-btn-sm"
                                  disabled={busy}
                                  onClick={() => onOpenChargeModal(rm)}
                                >
                                  + Cargo
                                </button>
                              </FeatureGate>
                              <PkPrintButton
                                label="🖨️ Cuenta"
                                payload={buildHotelStatementPayload(rm, customers)}
                              />
                              <button
                                type="button"
                                className="pk-btn pk-btn-emerald pk-btn-sm"
                                disabled={busy}
                                onClick={() => onCheckoutToPos(rm)}
                              >
                                🧾 Check-Out
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="pk-btn pk-btn-primary pk-btn-sm"
                              onClick={() => onOpenCheckInStudio(rm.id)}
                            >
                              🛎️ Check-In
                            </button>
                          )}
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
};
