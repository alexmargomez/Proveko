import React from 'react';
import { FeatureGate, PkPrintButton, PkTicketCard, formatCop } from '@platform/ui-sdk';
import { buildHotelStatementPayload } from '../../domain/documents';
import type { GuestOption, HotelRoom } from '../../domain/models';
import { buildRoomStayNodes, computeRoomTotals } from '../../domain/rules';

export interface ReceptionRoomsBoardProps {
  readonly rooms: readonly HotelRoom[];
  readonly customers: readonly GuestOption[];
  readonly busy: boolean;
  readonly onCheckoutToPos: (room: HotelRoom) => void;
  readonly onOpenChargeModal: (room: HotelRoom) => void;
  readonly onOpenCheckInStudio: (roomId: string) => void;
}

export const ReceptionRoomsBoard: React.FC<ReceptionRoomsBoardProps> = ({
  rooms,
  customers,
  busy,
  onCheckoutToPos,
  onOpenChargeModal,
  onOpenCheckInStudio,
}) => {
  return (
    <div className="pk-cards-showcase">
      {rooms.length === 0 ? (
        <div
          className="pk-card"
          style={{ gridColumn: '1 / -1', padding: 32, textAlign: 'center', color: 'var(--pk-muted)' }}
        >
          No se encontraron suites o habitaciones para el filtro seleccionado.
        </div>
      ) : (
        rooms.map((rm) => {
          const { occupied, available, stayNights, lodgingSubtotal, roomTotal } = computeRoomTotals(rm);

          if (occupied) {
            const chargeLines =
              rm.charges && rm.charges.length > 0
                ? rm.charges.slice(0, 3).map((ch) => ({
                    qty: 1,
                    name: ch.concept,
                    amount: formatCop(ch.amount),
                  }))
                : rm.extrasTotal > 0
                  ? [{ qty: 1, name: 'Consumos restaurante / minibar', amount: formatCop(rm.extrasTotal) }]
                  : [];

            return (
              <PkTicketCard
                key={rm.id}
                code={`Suite ${rm.roomNumber}`}
                timeAgo={`Folio ${rm.checkInCode} · Ingreso ${rm.checkInDate}`}
                channelBadge={{ label: rm.roomType, tone: 'blue' }}
                title={`👤 ${rm.guestName}`}
                subtitle={`${rm.guestDoc ? `Doc/NIT: ${rm.guestDoc} · ` : ''}${rm.floor}`}
                metaLine={`🌙 ${stayNights} noche(s) × ${formatCop(rm.nightlyRate)}`}
                items={[
                  { qty: stayNights, name: `Alojamiento ${rm.roomNumber}`, amount: formatCop(lodgingSubtotal) },
                  ...chargeLines,
                ]}
                totalLabel="SALDO HABITACIÓN"
                totalValue={formatCop(roomTotal)}
                processNodes={buildRoomStayNodes(rm)}
                statusPill={{ label: 'Huésped en Casa', tone: 'blue' }}
                primaryAction={{
                  label: '🧾 Check-Out y Facturar',
                  tone: 'purple',
                  disabled: busy,
                  onClick: () => onCheckoutToPos(rm),
                }}
                secondaryActions={
                  <>
                    <FeatureGate module="recepcion_habitaciones" feature="cargos_habitacion">
                      <button
                        type="button"
                        className="pk-btn pk-btn-outline pk-btn-sm"
                        disabled={busy}
                        onClick={() => onOpenChargeModal(rm)}
                      >
                        + Cargo Habitación
                      </button>
                    </FeatureGate>
                    <PkPrintButton
                      label="🖨️ Estado Cuenta"
                      payload={buildHotelStatementPayload(rm, customers)}
                    />
                  </>
                }
              />
            );
          }

          return (
            <PkTicketCard
              key={rm.id}
              code={`Suite ${rm.roomNumber}`}
              timeAgo={rm.floor}
              channelBadge={{ label: rm.roomType, tone: available ? 'emerald' : 'amber' }}
              title={rm.roomType}
              subtitle={`${rm.floor} · Acomodación lista para recepción`}
              items={[
                { qty: 1, name: 'Tarifa oficial por noche', amount: formatCop(rm.nightlyRate) },
              ]}
              totalLabel="TARIFA / NOCHE"
              totalValue={formatCop(rm.nightlyRate)}
              statusPill={{
                label: available ? 'Disponible para Check-In' : rm.status,
                tone: available ? 'emerald' : 'amber',
              }}
              primaryAction={
                available
                  ? {
                      label: '🛎️ Iniciar Check-In',
                      tone: 'emerald',
                      disabled: busy,
                      onClick: () => onOpenCheckInStudio(rm.id),
                    }
                  : undefined
              }
            />
          );
        })
      )}
    </div>
  );
};
