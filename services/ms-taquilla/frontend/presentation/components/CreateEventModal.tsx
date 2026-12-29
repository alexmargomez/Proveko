import React from 'react';
import { PkAutoCodeInput, PkModal, PkSimpleSelect } from '@platform/ui-sdk';
import { EVENT_ZONE_OPTIONS, type CreateEventDraft } from '../../domain/models';

export interface CreateEventModalProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly nextEventCode: string;
  readonly draft: CreateEventDraft;
  readonly onClose: () => void;
  readonly onPatchDraft: (patch: Partial<CreateEventDraft>) => void;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const CreateEventModal: React.FC<CreateEventModalProps> = ({
  open,
  busy,
  nextEventCode,
  draft,
  onClose,
  onPatchDraft,
  onSubmit,
}) => (
  <PkModal open={open} title="Programar Nuevo Evento / Función" onClose={onClose}>
    <form onSubmit={onSubmit} className="pk-form-grid cols-2">
      <PkAutoCodeInput label="Código Evento" value={nextEventCode} />
      <div className="pk-field">
        <label>Nombre del Evento / Función *</label>
        <input
          required
          value={draft.name}
          onChange={(e) => onPatchDraft({ name: e.target.value })}
          placeholder="Ej: Concierto Acústico Nocturno"
        />
      </div>
      <div className="pk-field">
        <label>Escenario / Sala</label>
        <input
          value={draft.venue}
          onChange={(e) => onPatchDraft({ venue: e.target.value })}
          placeholder="Ej: Auditorio Principal"
        />
      </div>
      <div className="pk-field">
        <label>Fecha Función</label>
        <input
          type="date"
          value={draft.eventDate}
          onChange={(e) => onPatchDraft({ eventDate: e.target.value })}
        />
      </div>
      <PkSimpleSelect
        label="Localidad"
        value={draft.zone}
        onChange={(zone) => onPatchDraft({ zone })}
        options={EVENT_ZONE_OPTIONS}
      />
      <div className="pk-field">
        <label>Tarifa Base ($) *</label>
        <input
          required
          type="number"
          min="0"
          step="any"
          value={draft.basePrice}
          onChange={(e) => onPatchDraft({ basePrice: e.target.value })}
        />
      </div>
      <div className="pk-field pk-col-span-full">
        <label>Aforo Máximo (Cupos) *</label>
        <input
          required
          type="number"
          min="1"
          step="1"
          value={draft.capacity}
          onChange={(e) => onPatchDraft({ capacity: e.target.value })}
        />
      </div>
      <div className="pk-form-actions">
        <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
          Cancelar
        </button>
        <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
          {busy ? 'Guardando...' : 'Guardar Función'}
        </button>
      </div>
    </form>
  </PkModal>
);
