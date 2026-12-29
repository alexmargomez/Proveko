import React from 'react';
import { PkPrintButton, formatCop } from '@platform/ui-sdk';
import type { Contract } from '../../domain/models';
import { buildContractPrintPayload } from '../../domain/printPayloads';

export interface ContractsTableViewProps {
  readonly contracts: readonly Contract[];
}

export const ContractsTableView: React.FC<ContractsTableViewProps> = ({ contracts }) => (
  <div className="pk-card-body">
    <div className="pk-table-wrap">
      <table className="pk-table">
        <thead>
          <tr>
            <th>Código</th>
            <th>Convenio / Entidad</th>
            <th>Tarifa Aplicable</th>
            <th className="num">Tope Contratado</th>
            <th className="num">Consumido</th>
            <th className="num">Saldo Disponible</th>
            <th>Certificado</th>
          </tr>
        </thead>
        <tbody>
          {contracts.map((cnt) => (
            <tr key={cnt.id}>
              <td>
                <strong>{cnt.code}</strong>
              </td>
              <td>
                <strong>{cnt.name}</strong>
                {cnt.entityNit && (
                  <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>NIT {cnt.entityNit}</div>
                )}
              </td>
              <td>
                <span className="pk-badge pk-badge-blue">{cnt.tariffName || 'General'}</span>
              </td>
              <td className="num">{formatCop(cnt.budgetCeiling)}</td>
              <td className="num">{formatCop(cnt.consumedAmount)}</td>
              <td className="num" style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                {formatCop(cnt.availableBalance)}
              </td>
              <td>
                <PkPrintButton
                  label="🖨️ Certificado"
                  payload={buildContractPrintPayload(cnt, formatCop)}
                />
              </td>
            </tr>
          ))}
          {contracts.length === 0 && (
            <tr>
              <td colSpan={7} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                No hay convenios comerciales registrados.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  </div>
);
