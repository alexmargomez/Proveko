import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type { TaxRetention } from '../../domain/models';

interface RetentionsListTabProps {
  nextRetentionCode: string;
  retentions: TaxRetention[];
  search: string;
  onSearchChange: (val: string) => void;
}

export const RetentionsListTab: React.FC<RetentionsListTabProps> = ({
  nextRetentionCode,
  retentions,
  search,
  onSearchChange,
}) => (
  <div className="pk-card">
    <div className="pk-datatable-toolbar">
      <input
        className="pk-input pk-datatable-search"
        placeholder="🔎 Filtrar retenciones por NIT, tercero, concepto exógena o municipio DANE..."
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
      />
      <span className="pk-badge pk-badge-blue">Próximo consecutivo: {nextRetentionCode}</span>
    </div>
    <div className="pk-card-body">
      {retentions.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 36, color: 'var(--pk-muted)' }}>
          No hay retenciones registradas con el filtro actual. Usa &quot;+ Registrar Retención&quot; para liquidar y causar automáticamente en el PUC.
        </div>
      ) : (
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Periodo</th>
                <th>Impuesto</th>
                <th>Concepto</th>
                <th>Tercero Retenido (NIT-DV)</th>
                <th>Municipio DANE</th>
                <th className="pk-num">Base Gravable</th>
                <th className="pk-num">Tarifa</th>
                <th className="pk-num">Retenido</th>
                <th>Asiento PUC</th>
              </tr>
            </thead>
            <tbody>
              {retentions.map((r) => (
                <tr key={r.id}>
                  <td>
                    <span className="pk-badge pk-badge-blue">{r.code}</span>
                  </td>
                  <td>{r.periodYm}</td>
                  <td>
                    <span
                      className={`pk-badge ${
                        r.taxKind === 'RETEICA' ? 'pk-badge-amber' : 'pk-badge-emerald'
                      }`}
                    >
                      {r.taxKind}
                    </span>
                  </td>
                  <td>
                    <strong>{r.conceptCode}</strong> · {r.conceptName}
                  </td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{r.thirdPartyName}</div>
                    <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                      NIT {r.thirdPartyNit}
                      {r.nitDv ? `-${r.nitDv}` : ''}
                    </div>
                  </td>
                  <td style={{ fontSize: 12 }}>
                    {r.daneCode} · {r.municipality}
                  </td>
                  <td className="pk-num">{formatCop(r.baseAmount)}</td>
                  <td className="pk-num">{r.ratePct}%</td>
                  <td className="pk-num" style={{ fontWeight: 800, color: '#0f172a' }}>
                    {formatCop(r.retainedAmount)}
                  </td>
                  <td>
                    {r.voucherCode ? (
                      <span className="pk-badge pk-badge-emerald">{r.voucherCode}</span>
                    ) : (
                      <span className="pk-badge pk-badge-slate">Solo Auxiliar</span>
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
