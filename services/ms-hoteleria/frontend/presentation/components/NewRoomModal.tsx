import React, { type FormEvent } from 'react';
import { PkModal, PkSimpleSelect } from '@platform/ui-sdk';
import { RECEPTION_FLOOR_OPTIONS, ROOM_TYPE_OPTIONS } from '../../domain/models';

export interface NewRoomModalProps {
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

export const NewRoomModal: React.FC<NewRoomModalProps> = ({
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
    <PkModal open={open} title="Registrar Nueva Habitación Hotelera" onClose={onClose}>
      <form onSubmit={onSubmit} className="pk-form-grid cols-2">
        <div className="pk-field">
          <label>Número o Nombre de Habitación *</label>
          <input
            required
            value={roomNumber}
            onChange={(e) => onRoomNumberChange(e.target.value)}
            placeholder="Ej: 204 o Suite 401"
          />
        </div>

        <PkSimpleSelect
          label="Tipo de Acomodación"
          value={roomType}
          onChange={onRoomTypeChange}
          options={ROOM_TYPE_OPTIONS}
        />

        <PkSimpleSelect
          label="Piso / Torre"
          value={floor}
          onChange={onFloorChange}
          options={RECEPTION_FLOOR_OPTIONS}
        />

        <div className="pk-field">
          <label>Tarifa por Noche (COP) *</label>
          <input
            required
            type="number"
            min="1000"
            step="1000"
            value={nightlyRate}
            onChange={(e) => onNightlyRateChange(e.target.value)}
          />
        </div>

        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Guardando...' : '💾 Guardar Habitación'}
          </button>
        </div>
      </form>
    </PkModal>
  );
};
