import React, { useMemo, useState } from 'react';
import { PkModal, PkPrintButton, formatCop } from '@platform/ui-sdk';
import type { WorkingPaper } from '../../domain/models';
import { buildWorkingPaperPrintPayload } from '../utils/printPayloads';

interface WorkingPapersTabProps {
  workingPapers: WorkingPaper[];
}

export const WorkingPapersTab: React.FC<WorkingPapersTabProps> = ({ workingPapers }) => {
  const [paperSearch, setPaperSearch] = useState('');
  const [selectedPaper, setSelectedPaper] = useState<WorkingPaper | null>(null);

  const filteredPapers = useMemo(() => {
    const q = paperSearch.trim().toLowerCase();
    if (!q) return workingPapers;
    return workingPapers.filter(
      (w) =>
        w.code.toLowerCase().includes(q) ||
        w.title.toLowerCase().includes(q) ||
        w.paperType.toLowerCase().includes(q) ||
        w.verdict.toLowerCase().includes(q)
    );
  }, [workingPapers, paperSearch]);

  return (
    <>
      <div className="pk-card">
        <div className="pk-datatable-toolbar">
          <input
            className="pk-input pk-datatable-search"
            placeholder="🔎 Buscar en papeles de trabajo por código PPT, tipo, periodo o dictamen..."
            value={paperSearch}
            onChange={(e) => setPaperSearch(e.target.value)}
          />
        </div>
        <div className="pk-card-body">
          {filteredPapers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 36, color: 'var(--pk-muted)' }}>
              Aún no hay papeles de trabajo archivados. Guarda dictámenes desde Exógena, UGPP, RST o Sanciones para conservar trazabilidad forense.
            </div>
          ) : (
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Fecha</th>
                    <th>Tipo</th>
                    <th>Título del Papel de Trabajo</th>
                    <th>Periodo</th>
                    <th className="pk-num">Valor Referencia</th>
                    <th>Dictamen</th>
                    <th>Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPapers.map((wp) => (
                    <tr key={wp.id}>
                      <td>
                        <span className="pk-badge pk-badge-blue">{wp.code}</span>
                      </td>
                      <td>{wp.createdAt}</td>
                      <td>
                        <span className="pk-badge pk-badge-slate">{wp.paperType}</span>
                      </td>
                      <td style={{ fontWeight: 700 }}>{wp.title}</td>
                      <td>{wp.periodYm}</td>
                      <td className="pk-num" style={{ fontWeight: 800 }}>
                        {formatCop(wp.summaryValue)}
                      </td>
                      <td style={{ fontSize: 12 }}>{wp.verdict}</td>
                      <td>
                        <button
                          type="button"
                          className="pk-btn pk-btn-outline pk-btn-sm"
                          onClick={() => setSelectedPaper(wp)}
                        >
                          Ver Expediente
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <PkModal
        open={Boolean(selectedPaper)}
        title={selectedPaper ? `Expediente ${selectedPaper.code} — ${selectedPaper.title}` : ''}
        onClose={() => setSelectedPaper(null)}
        maxWidth={680}
      >
        {selectedPaper && (
          <div className="pk-stack">
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: 'var(--pk-surface-alt, #f8fafc)',
                border: '1px solid var(--pk-border)',
                fontSize: 13,
              }}
            >
              <div>
                <strong>Tipo:</strong> {selectedPaper.paperType} · <strong>Periodo:</strong>{' '}
                {selectedPaper.periodYm} · <strong>Responsable:</strong> {selectedPaper.createdBy}
              </div>
              <div style={{ marginTop: 6 }}>
                <strong>Dictamen:</strong> {selectedPaper.verdict}
              </div>
            </div>

            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Variable Auditada</th>
                    <th>Valor Registrado</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(selectedPaper.payload || {}).map(([k, v]) => (
                    <tr key={k}>
                      <td style={{ fontWeight: 700 }}>{k}</td>
                      <td>
                        {typeof v === 'number'
                          ? Number.isInteger(v) && v > 1000
                            ? formatCop(v)
                            : String(v)
                          : typeof v === 'boolean'
                          ? v
                            ? 'Sí'
                            : 'No'
                          : JSON.stringify(v)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <PkPrintButton
                label="🖨️ Imprimir Papel de Trabajo"
                variant="primary"
                hide80mm
                payload={buildWorkingPaperPrintPayload(selectedPaper)}
              />
            </div>
          </div>
        )}
      </PkModal>
    </>
  );
};
