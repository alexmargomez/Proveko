import React, { useId } from 'react';
import { createPortal } from 'react-dom';
import { useModalStackLayer } from '../../application/modalStackManager';

export const PkModal: React.FC<{
  open: boolean;
  title: string;
  onClose: () => void;
  maxWidth?: number;
  children: React.ReactNode;
}> = ({ open, title, onClose, maxWidth = 640, children }) => {
  const titleId = useId();
  const { zIndex } = useModalStackLayer(open, onClose);

  if (!open || typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="pk-modal-backdrop"
      style={{ zIndex }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div className="pk-modal" style={{ maxWidth }} onClick={(e) => e.stopPropagation()}>
        <div className="pk-card-head" style={{ background: '#023047', color: '#ffffff' }}>
          <div className="pk-card-title" id={titleId} style={{ color: '#ffffff' }}>
            {title}
          </div>
          <button type="button" className="pk-btn pk-btn-hero-outline pk-btn-sm" onClick={onClose}>
            Cerrar
          </button>
        </div>
        <div className="pk-card-body">{children}</div>
      </div>
    </div>,
    document.body
  );
};
