import React from 'react';
import { PkModal } from './PkModal';

export const PkConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
}> = ({ open, title, message, confirmLabel = 'Confirmar', onConfirm, onCancel, busy = false }) => (
  <PkModal open={open} title={title} onClose={onCancel} maxWidth={460}>
    <p style={{ margin: '0 0 16px', fontSize: 13.5, color: '#334155', lineHeight: 1.5 }}>{message}</p>
    <div className="pk-row-actions" style={{ justifyContent: 'flex-end' }}>
      <button type="button" className="pk-btn pk-btn-outline" onClick={onCancel} disabled={busy}>
        Cancelar
      </button>
      <button type="button" className="pk-btn pk-btn-danger" onClick={onConfirm} disabled={busy}>
        {busy ? 'Procesando...' : confirmLabel}
      </button>
    </div>
  </PkModal>
);
