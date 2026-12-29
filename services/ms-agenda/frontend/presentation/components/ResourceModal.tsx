import React from 'react';
import { PkAutoCodeInput, PkModal } from '@platform/ui-sdk';
import type { CreateResourceDraft } from '../../domain/models';

export interface ResourceModalProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly nextResourceCode: string;
  readonly form: CreateResourceDraft;
  readonly onChangeForm: (patch: Partial<CreateResourceDraft>) => void;
  readonly onSubmit: (e: React.FormEvent) => void;
  readonly onClose: () => void;
}

export const ResourceModal: React.FC<ResourceModalProps> = ({
  open,
  busy,
  nextResourceCode,
  form,
  onChangeForm,
  onSubmit,
  onClose,
}) => {
  return (
    <PkModal
      open={open}
      title="👨‍⚕️ Nuevo Profesional / Recurso de Agenda"
      onClose={onClose}
      maxWidth={640}
    >
      <form onSubmit={onSubmit} className="pk-form-grid cols-2">
        <PkAutoCodeInput label="Código Recurso" value={nextResourceCode} />
        <div className="pk-field">
          <label>Teléfono Directo</label>
          <input
            value={form.phone}
            onChange={(e) => onChangeForm({ phone: e.target.value })}
            placeholder="Ej: 3115508899"
          />
        </div>
        <div className="pk-field pk-col-span-full">
          <label>Nombre Profesional / Sala / Recurso *</label>
          <input
            required
            value={form.name}
            onChange={(e) => onChangeForm({ name: e.target.value })}
            placeholder="Ej: Dr. Alejandro Vega / Consultorio 2"
          />
        </div>
        <div className="pk-field pk-col-span-full">
          <label>Especialidad / Área</label>
          <input
            value={form.specialty}
            onChange={(e) => onChangeForm({ specialty: e.target.value })}
            placeholder="Ej: Odontología / Asesoría Técnica"
          />
        </div>
        <div className="pk-form-actions">
          <button
            type="button"
            className="pk-btn pk-btn-outline"
            onClick={onClose}
            disabled={busy}
          >
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Guardando...' : '💾 Guardar Recurso'}
          </button>
        </div>
      </form>
    </PkModal>
  );
};
