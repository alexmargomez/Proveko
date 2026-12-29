import React, { type FormEvent } from 'react';
import { PkFullscreenDialog, PkSimpleSelect, PkTypeCards } from '@platform/ui-sdk';
import { RATES_FLOOR_OPTIONS, ROOM_TYPE_CARDS } from '../../domain/models';

export interface RoomStudioDialogProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly roomNumber: string;
  readonly roomType: string;
  readonly floor: string;
  readonly nightlyRate: string;
  readonly onRoomNumberChange: (val: string) => void;
  readonly onRoomTypeChange: (val: string) => void;
  readonly onFloorChange: (val: string) => void;
  readonly onNightlyRateChange: (val: string) => void;
  readonly onClose: () => void;
  readonly onSubmit: (e: FormEvent) => void;
}

export const RoomStudioDialog: React.FC<RoomStudioDialogProps> = ({
  open,
  busy,
  roomNumber,
  roomType,
  floor,
  nightlyRate,
  onRoomNumberChange,
  onRoomTypeChange,
  onFloorChange,
  onNightlyRateChange,
  onClose,
  onSubmit,
}) => {
  return (
    <PkFullscreenDialog
      open={open}
      title="Estudio de Configuración de Suite y Tarifario"
      subtitle="Define la categoría de acomodación, ubicación en torre/piso y tarifa oficial por noche."
      onClose={onClose}
      subheader={
        <PkTypeCards
          label="1. Categoría de Acomodación"
          options={ROOM_TYPE_CARDS}
          value={roomType}
          onChange={onRoomTypeChange}
          disabled={busy}
        />
      }
      footerActions={
        <>
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button
            type="submit"
            form="hoteleria-room-studio-form"
            className="pk-btn pk-btn-primary"
            disabled={busy}
          >
            {busy ? 'Guardando...' : '💾 Agregar Suite al Tarifario'}
          </button>
        </>
      }
    >
      <form id="hoteleria-room-studio-form" onSubmit={onSubmit} className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">2. Identificación y Tarifa Oficial</div>
        </div>
        <div className="pk-card-body">
          <div className="pk-form-grid">
            <div className="pk-field">
              <label>Número o Nombre de Habitación *</label>
              <input
                required
                value={roomNumber}
                onChange={(e) => onRoomNumberChange(e.target.value)}
                placeholder="Ej: 205 o Suite 402"
              />
            </div>

            <PkSimpleSelect
              label="Piso / Ubicación"
              value={floor}
              onChange={onFloorChange}
              options={RATES_FLOOR_OPTIONS}
            />

            <div className="pk-field">
              <label>Tarifa Oficial por Noche (COP) *</label>
              <input
                required
                type="number"
                min="1000"
                step="1000"
                value={nightlyRate}
                onChange={(e) => onNightlyRateChange(e.target.value)}
              />
            </div>
          </div>
        </div>
      </form>
    </PkFullscreenDialog>
  );
};
