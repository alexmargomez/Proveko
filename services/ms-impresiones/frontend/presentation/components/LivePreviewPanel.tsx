import React from 'react';
import type { CanvasPreviewVariant, PreviewDisplayData } from '../../domain/models';
import { LetterDocumentCanvas } from './LetterDocumentCanvas';
import { ThermalReceiptCanvas } from './ThermalReceiptCanvas';

export interface LivePreviewPanelProps {
  readonly canvasVariant: CanvasPreviewVariant;
  readonly preview: PreviewDisplayData;
  readonly previewing: boolean;
  readonly onSamplePrint: (variant: CanvasPreviewVariant) => Promise<void>;
}

export const LivePreviewPanel: React.FC<LivePreviewPanelProps> = ({
  canvasVariant,
  preview,
  previewing,
  onSamplePrint,
}) => (
  <div className="pk-card" style={{ position: 'sticky', top: 12 }}>
    <div className="pk-card-head">
      <div className="pk-card-title">👁️ Mesa de Luz — Lienzo Físico en Tiempo Real</div>
      <span className="pk-badge pk-badge-emerald">{preview.canvasBadgeLabel}</span>
    </div>
    <div
      style={{
        background: 'radial-gradient(circle at top, #cbd5e1 0%, #e2e8f0 55%, #dbe3ee 100%)',
        padding: '28px 20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 18,
        minHeight: 620,
      }}
    >
      {canvasVariant === 'tirilla_80mm' ? (
        <ThermalReceiptCanvas preview={preview} />
      ) : (
        <LetterDocumentCanvas preview={preview} canvasVariant={canvasVariant} />
      )}

      <div className="pk-row-actions" style={{ justifyContent: 'center' }}>
        <button
          type="button"
          className="pk-btn pk-btn-outline pk-btn-sm"
          disabled={previewing}
          onClick={() => void onSamplePrint('carta_membrete')}
        >
          🖨️ Visor Carta
        </button>
        <button
          type="button"
          className="pk-btn pk-btn-outline pk-btn-sm"
          disabled={previewing}
          onClick={() => void onSamplePrint('media_carta')}
        >
          🖨️ Visor Media Carta
        </button>
        <button
          type="button"
          className="pk-btn pk-btn-outline pk-btn-sm"
          disabled={previewing}
          onClick={() => void onSamplePrint('tirilla_80mm')}
        >
          🖨️ Visor Tirilla 80mm
        </button>
        <button
          type="button"
          className="pk-btn pk-btn-outline pk-btn-sm"
          disabled={previewing}
          onClick={() => void onSamplePrint('factura_taller')}
        >
          🖨️ Visor Automotriz
        </button>
      </div>
    </div>
  </div>
);
