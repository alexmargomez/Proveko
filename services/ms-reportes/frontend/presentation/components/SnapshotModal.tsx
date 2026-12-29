import React from 'react';
import {
  PkAutoCodeInput,
  PkModal,
  PkTypeCards,
  formatCop,
} from '@platform/ui-sdk';
import { SNAPSHOT_TYPE_CARDS } from '../../domain/models';

export interface SnapshotModalProps {
  open: boolean;
  busy: boolean;
  nextSnapshotCode: string;
  netOperatingProfit: number;
  snapshotTypeKey: string;
  snapshotNotes: string;
  onSelectType: (key: string) => void;
  onChangeNotes: (notes: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
}

export const SnapshotModal: React.FC<SnapshotModalProps> = ({
  open,
  busy,
  nextSnapshotCode,
  netOperatingProfit,
  snapshotTypeKey,
  snapshotNotes,
  onSelectType,
  onChangeNotes,
  onSubmit,
  onClose,
}) => (
  <PkModal
    open={open}
    maxWidth={680}
    title={`Guardar Corte Gerencial (${nextSnapshotCode})`}
    onClose={onClose}
  >
    <form onSubmit={onSubmit} className="pk-stack" style={{ gap: 16 }}>
      <PkTypeCards
        label="Tipo de Corte Histórico"
        options={SNAPSHOT_TYPE_CARDS}
        value={snapshotTypeKey}
        onChange={onSelectType}
      />

      <div className="pk-form-grid cols-2">
        <PkAutoCodeInput label="Consecutivo de Corte" value={nextSnapshotCode} />
        <div className="pk-field">
          <label>Utilidad Operativa Estimada</label>
          <input
            readOnly
            value={formatCop(netOperatingProfit)}
            style={{ fontWeight: 800 }}
          />
        </div>
        <div className="pk-field pk-col-span-full">
          <label>Observaciones de Auditoría / Cierre *</label>
          <input
            required
            value={snapshotNotes}
            onChange={(e) => onChangeNotes(e.target.value)}
            placeholder="Ej: Cierre operativo verificado de fin de jornada"
          />
        </div>
      </div>

      <div className="pk-form-actions">
        <button
          type="button"
          className="pk-btn pk-btn-outline"
          disabled={busy}
          onClick={onClose}
        >
          Cancelar
        </button>
        <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
          {busy ? 'Guardando...' : 'Guardar Corte en Histórico'}
        </button>
      </div>
    </form>
  </PkModal>
);
