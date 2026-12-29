import React, { type FormEvent } from 'react';
import {
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkSelect,
  PkTypeCards,
  formatCop,
} from '@platform/ui-sdk';
import {
  GUEST_TYPE_CARDS,
  type GuestOption,
  type GuestProfileType,
  type HotelRoom,
} from '../../domain/models';
import { CheckInGuestCard } from './CheckInGuestCard';

export interface CheckInStudioDialogProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly nextCheckInCode: string;
  readonly availableRooms: HotelRoom[];
  readonly customers: GuestOption[];
  readonly hasCustomerDirectory: boolean;
  readonly effectiveManualMode: boolean;
  readonly guestProfileType: GuestProfileType;
  readonly selectedRoomId: string;
  readonly activeStudioRoom: HotelRoom | null;
  readonly estimatedCheckInSubtotal: number;
  readonly nights: string;
  readonly selectedGuestId: string;
  readonly manualGuestName: string;
  readonly manualGuestDoc: string;
  readonly companionsCount: string;
  readonly corporateCompanyRef: string;
  readonly onClose: () => void;
  readonly onGuestProfileChange: (key: string) => void;
  readonly onSelectRoomId: (roomId: string) => void;
  readonly onOpenNewRoomModal: () => void;
  readonly onNightsChange: (val: string) => void;
  readonly onToggleManualGuest: () => void;
  readonly onSelectGuestId: (id: string) => void;
  readonly onManualGuestNameChange: (val: string) => void;
  readonly onManualGuestDocChange: (val: string) => void;
  readonly onCompanionsCountChange: (val: string) => void;
  readonly onCorporateCompanyRefChange: (val: string) => void;
  readonly onSubmit: (e: FormEvent) => void;
}

export const CheckInStudioDialog: React.FC<CheckInStudioDialogProps> = (props) => {
  const {
    open,
    busy,
    nextCheckInCode,
    availableRooms,
    guestProfileType,
    selectedRoomId,
    activeStudioRoom,
    estimatedCheckInSubtotal,
    nights,
    onClose,
    onGuestProfileChange,
    onSelectRoomId,
    onOpenNewRoomModal,
    onNightsChange,
    onSubmit,
  } = props;

  return (
    <PkFullscreenDialog
      open={open}
      title="Estudio Concierge de Recepción y Check-In Hotelero"
      subtitle="Selecciona el perfil del huésped, asigna la suite disponible y confirma el plan de noches."
      badge={{ label: nextCheckInCode, tone: 'emerald' }}
      onClose={onClose}
      subheader={
        <PkTypeCards
          label="1. Perfil de Estadía / Tipo de Huésped"
          options={GUEST_TYPE_CARDS}
          value={guestProfileType}
          onChange={onGuestProfileChange}
          disabled={busy}
        />
      }
      footerLeft={
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--pk-muted)', fontWeight: 700 }}>SUITE SELECCIONADA</div>
            <div style={{ fontWeight: 900, color: 'var(--pk-navy)' }}>
              {activeStudioRoom ? `${activeStudioRoom.roomNumber} (${activeStudioRoom.roomType})` : 'Sin seleccionar'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--pk-muted)', fontWeight: 700 }}>SUBTOTAL ALOJAMIENTO</div>
            <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--pk-emerald)' }}>
              {formatCop(estimatedCheckInSubtotal)}
            </div>
          </div>
        </div>
      }
      footerActions={
        <>
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button
            type="submit"
            form="hoteleria-checkin-studio-form"
            className="pk-btn pk-btn-primary"
            disabled={busy || availableRooms.length === 0}
          >
            {busy ? 'Procesando...' : '🏨 Confirmar Check-In y Entregar Llave'}
          </button>
        </>
      }
    >
      <form id="hoteleria-checkin-studio-form" onSubmit={onSubmit} className="pk-stack">
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">2. Selección de Suite Disponible y Plan de Noches</div>
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onOpenNewRoomModal}>
              + Registrar Nueva Habitación
            </button>
          </div>
          <div className="pk-card-body pk-stack">
            {availableRooms.length > 0 && (
              <div className="pk-type-grid">
                {availableRooms.slice(0, 6).map((rm) => {
                  const isSelected = rm.id === selectedRoomId;
                  return (
                    <button
                      key={rm.id}
                      type="button"
                      className={`pk-type-card${isSelected ? ' active' : ''}`}
                      onClick={() => onSelectRoomId(rm.id)}
                    >
                      <span className="pk-type-icon">🔑</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                          <span className="pk-type-title">Hab. {rm.roomNumber}</span>
                          <span className="pk-badge pk-badge-emerald">{formatCop(rm.nightlyRate)}</span>
                        </div>
                        <div className="pk-type-desc">{rm.roomType} · {rm.floor}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="pk-form-grid">
              <PkAutoCodeInput label="Folio Check-In" value={nextCheckInCode} />
              <PkSelect
                label="Habitación Disponible *"
                items={availableRooms}
                value={selectedRoomId}
                onChange={onSelectRoomId}
                getValue={(r) => r.id}
                getLabel={(r) => `${r.roomNumber} — ${r.roomType} (${formatCop(r.nightlyRate)}/noche)`}
                onCreateNew={onOpenNewRoomModal}
                createLabel="+ Nueva Habitación"
                emptyLabel={availableRooms.length === 0 ? 'Sin habitaciones disponibles' : undefined}
                searchable
              />
              <div className="pk-field">
                <label>Noches de Estadía *</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    required
                    type="number"
                    min="1"
                    max="365"
                    value={nights}
                    onChange={(e) => onNightsChange(e.target.value)}
                  />
                  {[1, 2, 3, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`pk-btn ${Number(nights) === n ? 'pk-btn-primary' : 'pk-btn-outline'} pk-btn-sm`}
                      onClick={() => onNightsChange(String(n))}
                    >
                      {n}n
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <CheckInGuestCard
          guestProfileType={guestProfileType}
          hasCustomerDirectory={props.hasCustomerDirectory}
          effectiveManualMode={props.effectiveManualMode}
          customers={props.customers}
          selectedGuestId={props.selectedGuestId}
          manualGuestName={props.manualGuestName}
          manualGuestDoc={props.manualGuestDoc}
          companionsCount={props.companionsCount}
          corporateCompanyRef={props.corporateCompanyRef}
          onToggleManualGuest={props.onToggleManualGuest}
          onSelectGuestId={props.onSelectGuestId}
          onManualGuestNameChange={props.onManualGuestNameChange}
          onManualGuestDocChange={props.onManualGuestDocChange}
          onCompanionsCountChange={props.onCompanionsCountChange}
          onCorporateCompanyRefChange={props.onCorporateCompanyRefChange}
        />
      </form>
    </PkFullscreenDialog>
  );
};
