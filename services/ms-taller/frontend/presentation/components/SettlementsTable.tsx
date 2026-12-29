import React from 'react';
import { PkPrintButton, formatCop } from '@platform/ui-sdk';
import { buildSettlementPrintPayload } from '../../domain/documents';
import type { SettlementRecord } from '../../domain/models';

interface SettlementsTableProps {
  settlements: readonly SettlementRecord[];
}

export const SettlementsTable: React.FC<SettlementsTableProps> = ({ settlements }) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">📜 Historial de Liquidaciones de Mano de Obra</div>
    </div>
    <div className="pk-card-body">
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Comprobante</th>
              <th>Fecha</th>
              <th>Especialista</th>
              <th>Base Mano de Obra</th>
              <th>% Comisión</th>
              <th>Pago Técnico</th>
              <th>Retención Taller</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {settlements.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 24 }}>
                  Aún no se han emitido comprobantes de liquidación en este periodo.
                </td>
              </tr>
            ) : (
              settlements.map((st) => (
                <tr key={st.id}>
                  <td style={{ fontWeight: 800 }}>{st.id}</td>
                  <td>{st.date}</td>
                  <td>{st.workerName}</td>
                  <td>{formatCop(st.grossLabor)}</td>
                  <td>{st.commissionPct}%</td>
                  <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                    {formatCop(st.technicianPayout)}
                  </td>
                  <td>{formatCop(st.companyRetention)}</td>
                  <td>
                    <PkPrintButton
                      label="🖨️ Recibo"
                      payload={buildSettlementPrintPayload(st, formatCop)}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
