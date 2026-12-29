import React from 'react';
import { downloadCsvUtf8, formatCop } from '@platform/ui-sdk';
import type { ExogenaPackageDraft, SaveWorkingPaperInput } from '../../domain/models';

interface Exogena1001TabProps {
  todayYM: string;
  exogenaDraft: ExogenaPackageDraft;
  busy: boolean;
  onSaveWorkingPaper: (payload: SaveWorkingPaperInput) => Promise<void>;
}

export const Exogena1001Tab: React.FC<Exogena1001TabProps> = ({
  todayYM,
  exogenaDraft,
  busy,
  onSaveWorkingPaper,
}) => {
  const exportCsv = () => {
    downloadCsvUtf8(
      'prevalidador_exogena_formato_1001.csv',
      [
        'Concepto',
        'Tipo Doc',
        'NIT Informado',
        'DV',
        'Razón Social / Tercero',
        'Código DANE',
        'Municipio',
        'Pago o Abono Deducible',
        'Retefuente Practicada',
        'ReteICA Practicado',
        'Estado Auditoría DIAN',
      ],
      exogenaDraft.format1001.map((r) => [
        r.conceptCode,
        r.docType,
        r.thirdPartyNit,
        r.nitDv,
        r.thirdPartyName,
        r.daneCode,
        r.municipality,
        r.grossAmount,
        r.retainedFuente,
        r.retainedIca,
        r.auditAlert || 'CONFORME',
      ])
    );
  };

  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">
          📑 Pre-Validador Formato 1001 — Pagos en Cuenta y Retenciones Practicadas
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
            📥 CSV Prevalidador 1001
          </button>
          <button
            type="button"
            className="pk-btn pk-btn-primary pk-btn-sm"
            disabled={busy}
            onClick={() =>
              void onSaveWorkingPaper({
                paperType: 'EXOGENA_1001',
                title: `Pre-Auditoría Exógena Formato 1001 (${exogenaDraft.format1001.length} registros)`,
                periodYm: todayYM,
                thirdPartyNit: 'DIAN-1001',
                summaryValue: exogenaDraft.total1001Pagos,
                verdict:
                  exogenaDraft.alertsCount === 0
                    ? 'SIN HALLAZGOS DE NIT NI CUANTÍAS GENÉRICAS'
                    : `${exogenaDraft.alertsCount} ALERTA(S) POR SUBSANAR ANTES DE GENERAR XML`,
                payload: {
                  totalPagos1001: exogenaDraft.total1001Pagos,
                  totalRetenciones1001: exogenaDraft.total1001Ret,
                  registros1001: exogenaDraft.format1001.length,
                  hallazgos: exogenaDraft.alertsCount,
                },
              })
            }
          >
            💾 Guardar Papel de Trabajo
          </button>
        </div>
      </div>
      <div className="pk-card-body">
        {exogenaDraft.format1001.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 36, color: 'var(--pk-muted)' }}>
            Aún no hay movimientos de costos, gastos (clases 5/6) o retenciones para consolidar el Formato 1001.
          </div>
        ) : (
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Concepto</th>
                  <th>TD</th>
                  <th>NIT-DV</th>
                  <th>Tercero Informado</th>
                  <th>DANE</th>
                  <th className="pk-num">Pago / Abono</th>
                  <th className="pk-num">Retefuente</th>
                  <th className="pk-num">ReteICA</th>
                  <th>Dictamen Pre-Auditor</th>
                </tr>
              </thead>
              <tbody>
                {exogenaDraft.format1001.map((row, idx) => (
                  <tr key={`${row.conceptCode}-${row.thirdPartyNit}-${idx}`}>
                    <td>
                      <strong>{row.conceptCode}</strong> · {row.conceptName}
                    </td>
                    <td>{row.docType}</td>
                    <td>
                      {row.thirdPartyNit}
                      {row.nitDv ? `-${row.nitDv}` : ''}
                    </td>
                    <td style={{ fontWeight: 700 }}>{row.thirdPartyName}</td>
                    <td>
                      {row.daneCode} · {row.municipality}
                    </td>
                    <td className="pk-num" style={{ fontWeight: 700 }}>
                      {formatCop(row.grossAmount)}
                    </td>
                    <td className="pk-num">{formatCop(row.retainedFuente)}</td>
                    <td className="pk-num">{formatCop(row.retainedIca)}</td>
                    <td>
                      {row.auditAlert ? (
                        <span className="pk-badge pk-badge-amber">⚠️ {row.auditAlert}</span>
                      ) : (
                        <span className="pk-badge pk-badge-emerald">✓ NIT y DV Conformes</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

interface Exogena1007TabProps {
  exogenaDraft: ExogenaPackageDraft;
}

export const Exogena1007Tab: React.FC<Exogena1007TabProps> = ({ exogenaDraft }) => {
  const exportCsv = () => {
    downloadCsvUtf8(
      'prevalidador_exogena_formato_1007.csv',
      [
        'Concepto',
        'Tipo Doc',
        'NIT Tercero',
        'DV',
        'Razón Social / Cliente',
        'Ingresos Brutos Recibidos',
        'Alerta Auditoría',
      ],
      exogenaDraft.format1007.map((r) => [
        r.conceptCode,
        r.docType,
        r.thirdPartyNit,
        r.nitDv,
        r.thirdPartyName,
        r.grossAmount,
        r.auditAlert || 'CONFORME',
      ])
    );
  };

  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">
          📈 Pre-Validador Formato 1007 — Ingresos Brutos Propios Recibidos
        </div>
        <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
          📥 CSV Prevalidador 1007
        </button>
      </div>
      <div className="pk-card-body">
        {exogenaDraft.format1007.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 36, color: 'var(--pk-muted)' }}>
            No se registran movimientos créditos en cuentas de ingreso (Clase 4) para el Formato 1007.
          </div>
        ) : (
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Concepto</th>
                  <th>Tipo Doc</th>
                  <th>NIT-DV</th>
                  <th>Cliente / Tercero</th>
                  <th className="pk-num">Ingreso Bruto Acumulado</th>
                  <th>Validación Tercero</th>
                </tr>
              </thead>
              <tbody>
                {exogenaDraft.format1007.map((row, idx) => (
                  <tr key={`${row.thirdPartyNit}-${idx}`}>
                    <td>
                      <strong>{row.conceptCode}</strong> · {row.conceptName}
                    </td>
                    <td>{row.docType}</td>
                    <td>
                      {row.thirdPartyNit}
                      {row.nitDv ? `-${row.nitDv}` : ''}
                    </td>
                    <td style={{ fontWeight: 700 }}>{row.thirdPartyName}</td>
                    <td className="pk-num" style={{ fontWeight: 800 }}>
                      {formatCop(row.grossAmount)}
                    </td>
                    <td>
                      {row.auditAlert ? (
                        <span className="pk-badge pk-badge-amber">⚠️ {row.auditAlert}</span>
                      ) : (
                        <span className="pk-badge pk-badge-emerald">✓ Conforme</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
