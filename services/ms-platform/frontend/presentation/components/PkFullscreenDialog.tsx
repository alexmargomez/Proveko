import React, { useId } from 'react';
import { createPortal } from 'react-dom';
import { useModalStackLayer } from '../../application/modalStackManager';

export const PkFullscreenDialog: React.FC<{
  open: boolean;
  title: string;
  subtitle?: string;
  badge?: { label: string; tone?: 'blue' | 'emerald' | 'amber' | 'rose' | 'slate' };
  onClose: () => void;
  subheader?: React.ReactNode;
  footerLeft?: React.ReactNode;
  footerActions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ open, title, subtitle, badge, onClose, subheader, footerLeft, footerActions, children }) => {
  const titleId = useId();
  const { zIndex } = useModalStackLayer(open, onClose);

  if (!open || typeof document === 'undefined') return null;

  const badgeClass =
    badge?.tone === 'emerald'
      ? 'pk-badge pk-badge-emerald'
      : badge?.tone === 'amber'
      ? 'pk-badge pk-badge-amber'
      : badge?.tone === 'rose'
      ? 'pk-badge pk-badge-rose'
      : badge?.tone === 'slate'
      ? 'pk-badge pk-badge-slate'
      : 'pk-badge pk-badge-blue';

  return createPortal(
    <div className="pk-fs-dialog" style={{ zIndex }} role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="pk-fs-header">
        <div className="pk-fs-header-main">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 className="pk-fs-title" id={titleId}>{title}</h2>
              {badge && <span className={badgeClass}>{badge.label}</span>}
            </div>
            {subtitle && <div className="pk-fs-subtitle">{subtitle}</div>}
          </div>
        </div>
        <button type="button" className="pk-btn pk-btn-hero-outline pk-fs-close-btn" onClick={onClose}>
          ✕ <span className="pk-fs-close-label">Cerrar Estudio</span>
        </button>
      </div>

      <div className="pk-fs-scroll">
        {subheader && (
          <div className="pk-fs-subheader">
            <div style={{ maxWidth: 1540, margin: '0 auto', minWidth: 0 }}>{subheader}</div>
          </div>
        )}

        <div className="pk-fs-body">
          <div className="pk-fs-container">{children}</div>
        </div>
      </div>

      {(footerLeft || footerActions) && (
        <div className="pk-fs-footer">
          <div className="pk-fs-footer-left">{footerLeft}</div>
          <div className="pk-row-actions pk-fs-footer-actions">{footerActions}</div>
        </div>
      )}
    </div>,
    document.body
  );
};
