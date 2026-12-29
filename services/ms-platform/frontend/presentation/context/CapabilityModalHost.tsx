import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { useModalStackLayer } from '../../application/modalStackManager';
import type { ActiveCapabilityModal, HtmlPreviewState } from './useCapabilityModals';

const CapabilityModalLayer: React.FC<{
  readonly modal: ActiveCapabilityModal;
  readonly onClose: () => void;
}> = ({ modal, onClose }) => {
  const { zIndex } = useModalStackLayer(true, onClose);
  const { Component, payload, apiPrefix } = modal;
  return <Component open payload={payload} apiPrefix={apiPrefix} zIndex={zIndex} onClose={onClose} />;
};

const IsolatedHtmlPreviewModal: React.FC<{
  readonly preview: HtmlPreviewState;
  readonly onClose: () => void;
}> = ({ preview, onClose }) => {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const { zIndex } = useModalStackLayer(true, onClose);

  const handlePrint = () => {
    const iframe = frameRef.current;
    const win = iframe?.contentWindow;
    if (!iframe || !win) return;
    if (win.document.readyState !== 'complete') {
      iframe.addEventListener('load', () => {
        win.focus();
        win.print();
      }, { once: true });
      return;
    }
    win.focus();
    win.print();
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="pk-modal-backdrop pk-print-modal-backdrop"
      style={{ zIndex }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={preview.title}
    >
      <div
        className="pk-modal"
        style={{
          maxWidth: 940,
          height: '88vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="pk-card-head"
          style={{ background: '#023047', color: '#fff', flexWrap: 'wrap', gap: 10, flexShrink: 0 }}
        >
          <div className="pk-card-title" style={{ color: '#fff' }}>
            {preview.title || 'Vista previa de documento'}
          </div>
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-emerald pk-btn-sm" onClick={handlePrint}>
              Imprimir / Guardar PDF
            </button>
            <button type="button" className="pk-btn pk-btn-hero-outline pk-btn-sm" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>
        <div style={{ flex: 1, background: '#cbd5e1', padding: 12, overflow: 'auto', display: 'flex', justifyContent: 'center' }}>
          <iframe
            ref={frameRef}
            title={preview.title || 'Documento imprimible'}
            srcDoc={preview.html}
            sandbox="allow-same-origin allow-modals"
            style={{
              width: '100%',
              height: '100%',
              border: '1px solid #94a3b8',
              borderRadius: 8,
              background: '#fff',
            }}
          />
        </div>
      </div>
    </div>,
    document.body
  );
};

export const CapabilityModalHost: React.FC<{
  readonly activeModals: readonly ActiveCapabilityModal[];
  readonly onCloseModal: (id: string) => void;
  readonly htmlPreview: HtmlPreviewState | null;
  readonly onCloseHtmlPreview: () => void;
}> = ({ activeModals, onCloseModal, htmlPreview, onCloseHtmlPreview }) => (
  <>
    {activeModals.map((modal) => (
      <CapabilityModalLayer key={modal.id} modal={modal} onClose={() => onCloseModal(modal.id)} />
    ))}
    {htmlPreview && <IsolatedHtmlPreviewModal preview={htmlPreview} onClose={onCloseHtmlPreview} />}
  </>
);
