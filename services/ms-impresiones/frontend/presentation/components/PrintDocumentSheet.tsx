import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { RenderedPrintDocument } from '../../domain/models';

export interface PrintDocumentSheetProps {
  readonly data: RenderedPrintDocument;
  readonly accent: string;
  readonly isThermal: boolean;
  readonly sheetRef: React.RefObject<HTMLDivElement>;
}

export const PrintDocumentSheet: React.FC<PrintDocumentSheetProps> = ({
  data,
  accent,
  isThermal,
  sheetRef,
}) => {
  const { document: docData, branding: brand } = data;

  return (
    <div
      ref={sheetRef}
      style={{
        width: '100%',
        maxWidth: isThermal ? 340 : 820,
        background: '#fff',
        borderRadius: 8,
        padding: isThermal ? 16 : 28,
        boxShadow: '0 10px 25px rgba(15,23,42,0.15)',
        fontFamily: isThermal ? 'monospace' : 'inherit',
        fontSize: isThermal ? 11.5 : 13,
        color: '#0f172a',
        height: 'fit-content',
      }}
    >
      <div
        style={{
          borderBottom: `3px solid ${accent}`,
          paddingBottom: 12,
          marginBottom: 14,
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div>
          <div style={{ fontSize: isThermal ? 14 : 18, fontWeight: 800, color: accent }}>
            {brand.companyName}
          </div>
          {brand.nit && <div>NIT: {brand.nit}</div>}
          {brand.taxRegime && <div style={{ color: '#475569', fontSize: 11.5 }}>{brand.taxRegime}</div>}
          {brand.address && (
            <div style={{ fontSize: 11.5 }}>
              {brand.address} {brand.phone ? `· Tel: ${brand.phone}` : ''}
            </div>
          )}
        </div>
        <div style={{ textAlign: isThermal ? 'left' : 'right' }}>
          <div style={{ fontWeight: 800, color: accent }}>{docData.documentType}</div>
          <div style={{ fontWeight: 800, fontSize: 15 }}>{docData.documentNumber}</div>
          <div style={{ fontSize: 11.5, color: '#475569' }}>Fecha: {docData.issueDate}</div>
        </div>
      </div>

      {(docData.customerName || docData.customerNit) && (
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: 10, marginBottom: 12 }}>
          <div>
            <strong>Cliente:</strong> {docData.customerName || 'Consumidor Final'}
          </div>
          {docData.customerNit && (
            <div>
              <strong>NIT / CC:</strong> {docData.customerNit}
            </div>
          )}
          {docData.paymentMethod && (
            <div>
              <strong>Pago:</strong> {docData.paymentMethod}
            </div>
          )}
        </div>
      )}

      {Object.keys(docData.extraFields).length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 12, fontSize: 12 }}>
          {Object.entries(docData.extraFields).map(([k, v]) => (
            <span key={k} style={{ background: '#f1f5f9', padding: '3px 8px', borderRadius: 4 }}>
              <strong>{k}:</strong> {v}
            </span>
          ))}
        </div>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 14 }}>
        <thead>
          <tr style={{ background: accent, color: '#fff' }}>
            <th style={{ padding: 6, textAlign: 'left' }}>Descripción</th>
            <th style={{ padding: 6, textAlign: 'right' }}>Cant</th>
            <th style={{ padding: 6, textAlign: 'right' }}>V. Unit</th>
            <th style={{ padding: 6, textAlign: 'right' }}>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {docData.items.map((it, idx) => (
            <tr key={`${it.code}-${idx}`} style={{ borderBottom: '1px solid #e2e8f0' }}>
              <td style={{ padding: 6 }}>
                {it.code ? `${it.code} · ` : ''}
                {it.description}
              </td>
              <td className="num" style={{ padding: 6, textAlign: 'right' }}>{it.quantity}</td>
              <td className="num" style={{ padding: 6, textAlign: 'right' }}>{formatCop(it.unitPrice)}</td>
              <td className="num" style={{ padding: 6, textAlign: 'right' }}>{formatCop(it.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 4,
          borderTop: '1px solid #cbd5e1',
          paddingTop: 10,
        }}
      >
        <div>
          Subtotal: <strong>{formatCop(docData.subtotal || 0)}</strong>
        </div>
        {docData.discountTotal > 0 && (
          <div>
            Descuento: <strong>-{formatCop(docData.discountTotal)}</strong>
          </div>
        )}
        {docData.taxTotal > 0 && (
          <div>
            Impuestos: <strong>{formatCop(docData.taxTotal)}</strong>
          </div>
        )}
        <div style={{ fontSize: 16, fontWeight: 800, color: accent }}>
          TOTAL: {formatCop(docData.grandTotal || 0)}
        </div>
      </div>

      {docData.notes && (
        <div style={{ marginTop: 12, fontSize: 12, color: '#334155' }}>
          <strong>Notas:</strong> {docData.notes}
        </div>
      )}
      {brand.dianResolution && (
        <div style={{ marginTop: 10, fontSize: 11, color: '#475569' }}>{brand.dianResolution}</div>
      )}
      {brand.footerWarranty && (
        <div style={{ marginTop: 6, fontSize: 10.5, color: '#64748b' }}>{brand.footerWarranty}</div>
      )}
    </div>
  );
};
