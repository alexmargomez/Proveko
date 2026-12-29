import React, { type FormEvent } from 'react';
import { PkAutoCodeInput, PkFullscreenDialog } from '@platform/ui-sdk';

export interface WorkerStudioDialogProps {
  open: boolean;
  busy: boolean;
  nextWorkerCode: string;
  wkName: string;
  wkDoc: string;
  wkSpecialty: string;
  wkCommission: string;
  wkPhone: string;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  onNameChange: (val: string) => void;
  onDocChange: (val: string) => void;
  onSpecialtyChange: (val: string) => void;
  onCommissionChange: (val: string) => void;
  onPhoneChange: (val: string) => void;
}

export const WorkerStudioDialog: React.FC<WorkerStudioDialogProps> = ({
  open,
  busy,
  nextWorkerCode,
  wkName,
  wkDoc,
  wkSpecialty,
  wkCommission,
  wkPhone,
  onClose,
  onSubmit,
  onNameChange,
  onDocChange,
  onSpecialtyChange,
  onCommissionChange,
  onPhoneChange,
}) => (
  <PkFullscreenDialog
    open={open}
    title="Estudio de Vinculación de Especialista Automotriz"
    subtitle="Configura el perfil técnico y el esquema porcentual de participación sobre mano de obra facturada."
    badge={{ label: nextWorkerCode, tone: 'blue' }}
    onClose={onClose}
    footerActions={
      <>
        <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
          Cancelar
        </button>
        <button
          type="submit"
          form="taller-worker-studio-form"
          className="pk-btn pk-btn-primary"
          disabled={busy}
        >
          {busy ? 'Guardando...' : '💾 Vincular Especialista'}
        </button>
      </>
    }
  >
    <form id="taller-worker-studio-form" onSubmit={onSubmit} className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">Datos del Técnico y Esquema de Comisión</div>
      </div>
      <div className="pk-card-body">
        <div className="pk-form-grid cols-2">
          <PkAutoCodeInput label="Código Especialista" value={nextWorkerCode} />
          <div className="pk-field">
            <label>Nombre Completo *</label>
            <input
              required
              value={wkName}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="Ej: Mauricio Cárdenas"
            />
          </div>
          <div className="pk-field">
            <label>Documento de Identidad</label>
            <input
              value={wkDoc}
              onChange={(e) => onDocChange(e.target.value)}
              placeholder="Número de identificación"
            />
          </div>
          <div className="pk-field">
            <label>Especialidad Técnica</label>
            <input
              value={wkSpecialty}
              onChange={(e) => onSpecialtyChange(e.target.value)}
              placeholder="Ej: Mecánica General e Inyección"
            />
          </div>
          <div className="pk-field">
            <label>% Comisión Mano de Obra *</label>
            <input
              required
              type="number"
              min="0"
              max="100"
              step="1"
              value={wkCommission}
              onChange={(e) => onCommissionChange(e.target.value)}
            />
          </div>
          <div className="pk-field">
            <label>Teléfono Móvil</label>
            <input
              value={wkPhone}
              onChange={(e) => onPhoneChange(e.target.value)}
              placeholder="Ej: 3005128900"
            />
          </div>
        </div>
      </div>
    </form>
  </PkFullscreenDialog>
);
