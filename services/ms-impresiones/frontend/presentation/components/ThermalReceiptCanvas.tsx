import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { PreviewDisplayData } from '../../domain/models';
import { SAMPLE_ITEMS, SAMPLE_TOTALS } from '../../domain/rules';

export interface ThermalReceiptCanvasProps {
  readonly preview: PreviewDisplayData;
}

export const ThermalReceiptCanvas: React.FC<ThermalReceiptCanvasProps> = ({ preview }) => (
  <div
    style={{
      width: '100%',
      maxWidth: 320,
      background: '#fffef9',
      color: '#0f172a',
      boxShadow: '0 20px 42px rgba(15, 23, 42, 0.24)',
      fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",
      fontSize: 11.5,
      lineHeight: 1.45,
      position: 'relative',
      borderLeft: '1px solid #e2e8f0',
      borderRight: '1px solid #e2e8f0',
    }}
  >
    <div
      style={{
        height: 10,
        background: 'repeating-linear-gradient(-45deg, #cbd5e1, #cbd5e1 5px, #fffef9 5px, #fffef9 10px)',
        borderBottom: '2px dashed #94a3b8',
      }}
    />

    <div style={{ padding: '16px 16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          height: 6,
          borderRadius: 999,
          background: preview.safeColor,
          marginBottom: 2,
        }}
      />
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 13.5, fontWeight: 900, color: preview.safeColor }}>{preview.displayCompany}</div>
        <div style={{ fontSize: 10.5, marginTop: 2 }}>NIT: {preview.displayNit}</div>
        <div style={{ fontSize: 10, color: '#475569' }}>{preview.displayRegime}</div>
        <div style={{ fontSize: 10, color: '#475569' }}>{preview.displayAddress}</div>
        <div style={{ fontSize: 10, color: '#475569' }}>Tel: {preview.displayPhone}</div>
      </div>

      <div style={{ borderTop: '1.5px dashed #64748b', borderBottom: '1.5px dashed #64748b', padding: '6px 0' }}>
        <div style={{ fontWeight: 900, textAlign: 'center' }}>FACTURA ELECTRÓNICA POS</div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
          <span>N° FEVP-9012</span>
          <span>CAJA 01</span>
        </div>
        <div style={{ fontSize: 10, color: '#334155', marginTop: 2 }}>
          Adq: Comercializadora Andina S.A.S.
          <br />
          NIT: 901.452.100-2 · Pago: Transf.
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 10.5 }}>
          <span>CANT / DESCRIPCIÓN</span>
          <span>VALOR</span>
        </div>
        {SAMPLE_ITEMS.map((it) => (
          <div key={it.code}>
            <div style={{ fontWeight: 700 }}>{it.description}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: '#334155' }}>
              <span>
                {it.quantity} x {formatCop(it.unitPrice)} (IVA {it.taxPct}%)
              </span>
              <strong style={{ color: '#0f172a' }}>{formatCop(it.subtotal)}</strong>
            </div>
          </div>
        ))}
      </div>

      <div style={{ borderTop: '1.5px dashed #64748b', paddingTop: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>SUBTOTAL:</span>
          <span>{formatCop(SAMPLE_TOTALS.subtotal)}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>IVA (19%):</span>
          <span>{formatCop(SAMPLE_TOTALS.taxTotal)}</span>
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 14,
            fontWeight: 900,
            color: preview.safeColor,
            marginTop: 4,
            paddingTop: 4,
            borderTop: '1px solid #cbd5e1',
          }}
        >
          <span>TOTAL COP:</span>
          <span>{formatCop(SAMPLE_TOTALS.grandTotal)}</span>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 6,
          padding: '8px 0',
          borderTop: '1px dashed #94a3b8',
        }}
      >
        <div
          style={{
            width: 68,
            height: 68,
            border: `2px solid ${preview.safeColor}`,
            borderRadius: 6,
            background: 'repeating-conic-gradient(#0f172a 0% 25%, #ffffff 0% 50%) 50% / 12px 12px',
          }}
        />
        <div style={{ fontSize: 9, color: '#475569', textAlign: 'center', wordBreak: 'break-all' }}>
          CUFE: 94a8f102e9c471b03d8a22f1c604e88b9912d4a0
        </div>
      </div>

      <div style={{ fontSize: 9.5, color: '#475569', textAlign: 'center' }}>{preview.displayResolution}</div>
      <div
        style={{
          fontSize: 9.5,
          color: '#334155',
          textAlign: 'center',
          borderTop: '1px dashed #cbd5e1',
          paddingTop: 6,
        }}
      >
        {preview.displayWarranty}
      </div>
    </div>

    <div
      style={{
        height: 10,
        borderTop: '2px dashed #94a3b8',
        background: 'repeating-linear-gradient(45deg, #cbd5e1, #cbd5e1 5px, #fffef9 5px, #fffef9 10px)',
      }}
    />
  </div>
);
