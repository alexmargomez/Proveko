import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { CanvasPreviewVariant, PreviewDisplayData } from '../../domain/models';
import { SAMPLE_ITEMS, SAMPLE_TOTALS } from '../../domain/rules';
import { AutomotiveTechnicalBlock } from './AutomotiveTechnicalBlock';

export interface LetterDocumentCanvasProps {
  readonly preview: PreviewDisplayData;
  readonly canvasVariant: Exclude<CanvasPreviewVariant, 'tirilla_80mm'>;
}

export const LetterDocumentCanvas: React.FC<LetterDocumentCanvasProps> = ({ preview, canvasVariant }) => {
  const isHalfLetter = canvasVariant === 'media_carta';
  const isAutomotive = canvasVariant === 'factura_taller';

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 640,
        background: '#ffffff',
        borderRadius: 6,
        overflow: 'hidden',
        boxShadow: '0 22px 48px rgba(15, 23, 42, 0.22)',
        border: '1px solid #cbd5e1',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ height: isHalfLetter ? 7 : 11, background: preview.safeColor }} />

      <div
        style={{
          padding: isHalfLetter ? '16px 20px' : '24px 26px',
          display: 'flex',
          flexDirection: 'column',
          gap: isHalfLetter ? 12 : 16,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 14,
            borderBottom: `2.5px solid ${preview.safeColor}`,
            paddingBottom: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', flex: 1, minWidth: 'min(100%, 220px)' }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: preview.safeColor,
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: 18,
                flexShrink: 0,
              }}
            >
              {preview.displayCompany.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div style={{ fontSize: 16.5, fontWeight: 900, color: preview.safeColor, lineHeight: 1.2 }}>
                {preview.displayCompany}
              </div>
              <div style={{ fontSize: 11.5, color: '#334155', marginTop: 4, lineHeight: 1.4 }}>
                <strong>NIT:</strong> {preview.displayNit} · {preview.displayRegime}
                <br />
                {preview.displayAddress}
                <br />
                Tel: {preview.displayPhone} · {preview.displayEmail}
              </div>
            </div>
          </div>

          <div
            style={{
              border: `2px solid ${preview.safeColor}`,
              borderRadius: 8,
              padding: '8px 14px',
              textAlign: 'right',
              background: '#f8fafc',
            }}
          >
            <div style={{ fontSize: 10, fontWeight: 900, color: preview.safeColor, letterSpacing: '0.04em' }}>
              {isAutomotive ? 'FACTURA / ORDEN AUTOMOTRIZ' : 'FACTURA ELECTRÓNICA DE VENTA'}
            </div>
            <div style={{ fontSize: 16, fontWeight: 900, color: '#0f172a', marginTop: 2 }}>FEVP-9012</div>
            <div style={{ fontSize: 10.5, color: '#64748b' }}>Emisión: 2026-11-26 · Contado</div>
          </div>
        </div>

        <div
          className="pk-grid-2"
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 8,
            padding: '9px 12px',
            gap: '4px 12px',
            fontSize: 11.5,
            color: '#1e293b',
          }}
        >
          <div>
            <strong>Cliente:</strong> Comercializadora Andina S.A.S.
          </div>
          <div>
            <strong>NIT / CC:</strong> 901.452.100-2
          </div>
          <div>
            <strong>Dirección:</strong> Cra. 15 # 93-40 Of. 301 — Bogotá
          </div>
          <div>
            <strong>Medio Pago:</strong> Transferencia Bancaria
          </div>
        </div>

        {isAutomotive && <AutomotiveTechnicalBlock safeColor={preview.safeColor} />}

        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
          <thead>
            <tr style={{ background: preview.safeColor, color: '#ffffff' }}>
              <th style={{ padding: '7px 9px', textAlign: 'left' }}>Código</th>
              <th style={{ padding: '7px 9px', textAlign: 'left' }}>Descripción</th>
              <th style={{ padding: '7px 9px', textAlign: 'right' }}>Cant.</th>
              <th style={{ padding: '7px 9px', textAlign: 'right' }}>V. Unit.</th>
              <th style={{ padding: '7px 9px', textAlign: 'right' }}>Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE_ITEMS.map((it) => (
              <tr key={it.code} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '7px 9px', fontWeight: 700 }}>{it.code}</td>
                <td style={{ padding: '7px 9px' }}>{it.description}</td>
                <td style={{ padding: '7px 9px', textAlign: 'right' }}>{it.quantity}</td>
                <td style={{ padding: '7px 9px', textAlign: 'right' }}>{formatCop(it.unitPrice)}</td>
                <td style={{ padding: '7px 9px', textAlign: 'right', fontWeight: 700 }}>
                  {formatCop(it.subtotal)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, maxWidth: 330 }}>
            <div
              style={{
                width: 56,
                height: 56,
                border: `2px solid ${preview.safeColor}`,
                borderRadius: 6,
                flexShrink: 0,
                background: 'repeating-conic-gradient(#0f172a 0% 25%, #ffffff 0% 50%) 50% / 10px 10px',
              }}
            />
            <div style={{ fontSize: 9.5, color: '#475569', lineHeight: 1.35 }}>
              <strong style={{ color: '#0f172a' }}>Validación Previa DIAN · CUFE SHA-384</strong>
              <br />
              94a8f102e9c471b03d8a22f1c604e88b9912d4a0c17e
              <br />
              {preview.displayResolution}
            </div>
          </div>

          <div
            style={{
              minWidth: 'min(100%, 210px)',
              border: '1px solid #cbd5e1',
              borderRadius: 8,
              padding: '8px 12px',
              background: '#f8fafc',
              fontSize: 11.5,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal:</span>
              <strong>{formatCop(SAMPLE_TOTALS.subtotal)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
              <span>IVA (19%):</span>
              <strong>{formatCop(SAMPLE_TOTALS.taxTotal)}</strong>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: 6,
                paddingTop: 6,
                borderTop: `2px solid ${preview.safeColor}`,
                fontSize: 13.5,
                fontWeight: 900,
                color: preview.safeColor,
              }}
            >
              <span>TOTAL:</span>
              <span>{formatCop(SAMPLE_TOTALS.grandTotal)}</span>
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px dashed #cbd5e1',
            paddingTop: 9,
            fontSize: 10.5,
            color: '#475569',
            textAlign: 'center',
          }}
        >
          {preview.displayWarranty}
        </div>
      </div>
    </div>
  );
};
