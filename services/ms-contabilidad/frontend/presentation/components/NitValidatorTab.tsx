import React, { useMemo, useState } from 'react';
import { downloadCsvUtf8 } from '@platform/ui-sdk';
import type { NitApiValidation } from '../../domain/models';
import { validateBatchNits } from '../../domain/rules';

interface NitValidatorTabProps {
  busy: boolean;
  onValidateNitApi: (nit: string) => Promise<NitApiValidation>;
}

export const NitValidatorTab: React.FC<NitValidatorTabProps> = ({ busy, onValidateNitApi }) => {
  const [singleNitInput, setSingleNitInput] = useState('900123456');
  const [singleNitResult, setSingleNitResult] = useState<NitApiValidation | null>(null);
  const [batchNitText, setBatchNitText] = useState('900123456\n830045678\n800197268\n222222222');

  const batchNitRows = useMemo(() => validateBatchNits(batchNitText), [batchNitText]);

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: 16,
      }}
    >
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">🔢 Verificador Oficial DIAN Módulo 11 (Pesos Primos)</div>
        </div>
        <div className="pk-card-body pk-stack">
          <div className="pk-field">
            <label>NIT o Cédula a Verificar (con o sin guion DV)</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="pk-input"
                value={singleNitInput}
                onChange={(e) => setSingleNitInput(e.target.value)}
                placeholder="Ej: 900123456 o 900123456-8"
              />
              <button
                type="button"
                className="pk-btn pk-btn-primary"
                disabled={busy}
                onClick={async () => {
                  const res = await onValidateNitApi(singleNitInput);
                  setSingleNitResult(res);
                }}
              >
                Verificar DV
              </button>
            </div>
          </div>

          {singleNitResult && (
            <div
              style={{
                padding: 14,
                borderRadius: 12,
                border: '1px solid var(--pk-border)',
                background: singleNitResult.valid ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
              }}
            >
              <div style={{ fontWeight: 800, fontSize: 15 }}>
                {singleNitResult.valid ? '✓ ' : '⚠️ '}
                {singleNitResult.formattedNit || singleNitResult.rawInput}
              </div>
              <div style={{ fontSize: 13, marginTop: 4 }}>{singleNitResult.message}</div>
              {singleNitResult.computedDv && (
                <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 4 }}>
                  Base numérica: <strong>{singleNitResult.baseNit}</strong> · Dígito Módulo 11:{' '}
                  <strong>{singleNitResult.computedDv}</strong>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">
            📋 Cálculo Masivo de DV para Rutero / Exógena ({batchNitRows.length})
          </div>
          <button
            type="button"
            className="pk-btn pk-btn-outline pk-btn-sm"
            onClick={() =>
              downloadCsvUtf8(
                'validacion_masiva_nit_modulo11.csv',
                ['Entrada', 'NIT Base', 'DV Calculado', 'NIT Formateado', 'Estado'],
                batchNitRows.map((row) => [
                  row.raw,
                  row.baseNit,
                  row.dv,
                  row.formatted,
                  row.valid ? 'VALIDO' : 'REVISAR',
                ])
              )
            }
          >
            📥 CSV Lote
          </button>
        </div>
        <div className="pk-card-body pk-stack">
          <div className="pk-field">
            <label>Pega uno o varios NITs separados por salto de línea o coma</label>
            <textarea
              className="pk-input"
              rows={4}
              value={batchNitText}
              onChange={(e) => setBatchNitText(e.target.value)}
            />
          </div>
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Entrada</th>
                  <th>NIT Base</th>
                  <th>DV</th>
                  <th>Formato DIAN</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {batchNitRows.map((row, idx) => (
                  <tr key={`${row.raw}-${idx}`}>
                    <td>{row.raw}</td>
                    <td>{row.baseNit}</td>
                    <td>
                      <strong>{row.dv}</strong>
                    </td>
                    <td>{row.formatted}</td>
                    <td>
                      <span
                        className={`pk-badge ${
                          row.valid ? 'pk-badge-emerald' : 'pk-badge-amber'
                        }`}
                      >
                        {row.valid ? 'Válido' : 'Revisar DV'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
