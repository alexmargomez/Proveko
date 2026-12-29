import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useToast, type CapabilityModalProps } from '@platform/ui-sdk';
import type { ImpresionesActions } from '../../application/actions';
import type { RenderedPrintDocument } from '../../domain/models';
import {
  buildModalFormatOptions,
  buildPrintPageCss,
  extractInitialVariant,
  sanitizePreviewColor,
} from '../../domain/rules';
import { PrintDocumentSheet } from './PrintDocumentSheet';

export interface DocumentPrintCapabilityModalProps extends CapabilityModalProps {
  readonly actions: ImpresionesActions;
}

export const DocumentPrintCapabilityModal: React.FC<DocumentPrintCapabilityModalProps> = ({
  open,
  payload,
  zIndex,
  onClose,
  actions,
}) => {
  const { toast } = useToast();
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [data, setData] = useState<RenderedPrintDocument | null>(null);
  const [loading, setLoading] = useState(false);

  const initialVariant = extractInitialVariant(payload);
  const [activeFormat, setActiveFormat] = useState(initialVariant);

  const fetchDocument = useCallback(
    async (variant: string) => {
      setLoading(true);
      try {
        const resp = await actions.renderDocument(payload, variant);
        setData(resp);
        setActiveFormat(resp.format || variant);
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible preparar el documento');
      } finally {
        setLoading(false);
      }
    },
    [actions, payload, toast]
  );

  useEffect(() => {
    if (open) void fetchDocument(initialVariant);
  }, [fetchDocument, initialVariant, open]);

  const handlePrint = () => {
    const node = sheetRef.current;
    if (!node) return;
    const win = window.open('', '_blank', 'width=920,height=780');
    if (!win) {
      window.print();
      return;
    }
    const doc = win.document;
    doc.open();
    doc.write(
      `<!doctype html><html lang="es"><head><meta charset="utf-8"/><title></title><style>${buildPrintPageCss(
        activeFormat
      )}</style></head><body></body></html>`
    );
    doc.close();
    doc.title = data?.title || 'Documento';
    doc.body.appendChild(doc.importNode(node, true));
    win.focus();
    win.print();
  };

  if (!open || typeof document === 'undefined') return null;

  const isThermal = activeFormat === 'tirilla_80mm';
  const accent = sanitizePreviewColor(data?.branding?.primaryColor);
  const formatOptions = buildModalFormatOptions(initialVariant);

  return createPortal(
    <div
      className="pk-modal-backdrop pk-print-modal-backdrop"
      style={{ zIndex }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={data?.title || 'Vista previa de documento'}
    >
      <div
        className="pk-modal"
        style={{
          maxWidth: isThermal ? 640 : 940,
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
            {data?.title || 'Preparando documento...'}
          </div>
          <div className="pk-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
            <div
              role="group"
              aria-label="Formato de papel"
              style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.12)', borderRadius: 8, padding: 3, gap: 2 }}
            >
              {formatOptions.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  disabled={loading}
                  onClick={() => void fetchDocument(opt.key)}
                  style={{
                    border: 'none',
                    borderRadius: 6,
                    padding: '5px 10px',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: loading ? 'wait' : 'pointer',
                    background: activeFormat === opt.key ? '#ffffff' : 'transparent',
                    color: activeFormat === opt.key ? '#023047' : '#e2e8f0',
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="pk-btn pk-btn-emerald pk-btn-sm"
              disabled={loading || !data}
              onClick={handlePrint}
            >
              Imprimir / Guardar PDF
            </button>
            <button type="button" className="pk-btn pk-btn-hero-outline pk-btn-sm" onClick={onClose}>
              Cerrar
            </button>
          </div>
        </div>

        <div style={{ flex: 1, background: '#cbd5e1', padding: 16, overflow: 'auto', display: 'flex', justifyContent: 'center' }}>
          {!data || loading ? (
            <div style={{ alignSelf: 'center', color: '#334155', fontWeight: 700 }}>Cargando documento...</div>
          ) : (
            <PrintDocumentSheet data={data} accent={accent} isThermal={isThermal} sheetRef={sheetRef} />
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
