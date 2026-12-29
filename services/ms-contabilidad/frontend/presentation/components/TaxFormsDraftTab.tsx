import React from 'react';
import { PkPrintButton, formatCop } from '@platform/ui-sdk';
import type { TaxDraftSummary } from '../../domain/models';
import { buildForm300PrintPayload, buildForm350PrintPayload } from '../utils/printPayloads';

interface TaxFormsDraftTabProps {
  todayYM: string;
  taxDraft: TaxDraftSummary;
}

export const TaxFormsDraftTab: React.FC<TaxFormsDraftTabProps> = ({ todayYM, taxDraft }) => (
  <div
    style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
      gap: 16,
    }}
  >
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">🏛️ Borrador Formulario 300 — Declaración de IVA</div>
        <PkPrintButton
          label="🖨️ Imprimir Borrador 300"
          hide80mm
          payload={buildForm300PrintPayload(taxDraft, todayYM)}
        />
      </div>
      <div className="pk-card-body">
        <table className="pk-table">
          <tbody>
            <tr>
              <td>
                <strong>240805</strong> · IVA Generado en Operaciones Gravadas
              </td>
              <td className="pk-num" style={{ fontWeight: 700 }}>
                {formatCop(taxDraft.ivaGenerado)}
              </td>
            </tr>
            <tr>
              <td>
                <strong>240810</strong> · (-) IVA Descontable en Compras y Gastos
              </td>
              <td className="pk-num" style={{ fontWeight: 700, color: 'var(--pk-emerald)' }}>
                {formatCop(taxDraft.ivaDescontable)}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 800 }}>Saldo Neto a Pagar Formulario 300</td>
              <td className="pk-num" style={{ fontWeight: 900, color: 'var(--pk-rose)' }}>
                {formatCop(taxDraft.ivaSaldoPagar)}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 800 }}>Saldo a Favor del Periodo (si aplica)</td>
              <td className="pk-num" style={{ fontWeight: 900, color: 'var(--pk-emerald)' }}>
                {formatCop(taxDraft.ivaSaldoFavor)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">
          🏛️ Borrador Formulario 350 — Retención en la Fuente e ICA
        </div>
        <PkPrintButton
          label="🖨️ Imprimir Borrador 350"
          hide80mm
          payload={buildForm350PrintPayload(taxDraft, todayYM)}
        />
      </div>
      <div className="pk-card-body">
        <table className="pk-table">
          <tbody>
            <tr>
              <td>
                <strong>236515</strong> · Honorarios y Consultoría
              </td>
              <td className="pk-num">{formatCop(taxDraft.retefuenteHonorarios)}</td>
            </tr>
            <tr>
              <td>
                <strong>236525</strong> · Servicios Generales
              </td>
              <td className="pk-num">{formatCop(taxDraft.retefuenteServicios)}</td>
            </tr>
            <tr>
              <td>
                <strong>236530</strong> · Arrendamientos
              </td>
              <td className="pk-num">{formatCop(taxDraft.retefuenteArrendamientos)}</td>
            </tr>
            <tr>
              <td>
                <strong>236540</strong> · Compras Generales
              </td>
              <td className="pk-num">{formatCop(taxDraft.retefuenteCompras)}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 800 }}>Total Retefuente Mayorizada (2365)</td>
              <td className="pk-num" style={{ fontWeight: 900, color: '#0f172a' }}>
                {formatCop(taxDraft.retefuenteTotalPuc)}
              </td>
            </tr>
            <tr>
              <td>
                <strong>236805</strong> · ReteICA Municipal por Pagar
              </td>
              <td className="pk-num" style={{ fontWeight: 700, color: 'var(--pk-amber)' }}>
                {formatCop(taxDraft.reteicaPuc)}
              </td>
            </tr>
            <tr>
              <td>
                <strong>135515</strong> · Anticipo Retefuente a Favor (Clientes)
              </td>
              <td className="pk-num" style={{ fontWeight: 700, color: 'var(--pk-emerald)' }}>
                {formatCop(taxDraft.anticipoRetefuenteFavor)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
