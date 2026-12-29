import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type {
  RemoteBankMovement,
  RemoteExpense,
  RemoteIncome,
} from '../../domain/models';
import { formatDateTimeLabel } from '../../domain/rules';

export interface CajaReportTablesProps {
  subTab: 'egresos' | 'ingresos' | 'bancos';
  expenses: RemoteExpense[];
  incomes: RemoteIncome[];
  bankMovements: RemoteBankMovement[];
}

export const CajaReportTables: React.FC<CajaReportTablesProps> = ({
  subTab,
  expenses,
  incomes,
  bankMovements,
}) => {
  if (subTab === 'egresos') {
    return (
      <table className="pk-table">
        <thead>
          <tr>
            <th>Comprobante</th>
            <th>Fecha</th>
            <th>Categoría</th>
            <th>Concepto</th>
            <th>Origen</th>
            <th>Responsable</th>
            <th>Valor</th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((e) => (
            <tr key={e.id}>
              <td style={{ fontWeight: 800 }}>{e.code || e.id}</td>
              <td>{formatDateTimeLabel(e.date || e.createdAt)}</td>
              <td>
                <span className="pk-badge pk-badge-amber">{e.category}</span>
              </td>
              <td>{e.description}</td>
              <td>{e.paymentSource || 'Caja Principal'}</td>
              <td>{e.responsible || 'Turno'}</td>
              <td style={{ fontWeight: 800, color: 'var(--pk-rose)' }}>
                {formatCop(e.amount)}
              </td>
            </tr>
          ))}
          {expenses.length === 0 && (
            <tr>
              <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                No se encontraron egresos para los filtros seleccionados.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    );
  }

  if (subTab === 'ingresos') {
    return (
      <table className="pk-table">
        <thead>
          <tr>
            <th>Documento</th>
            <th>Fecha</th>
            <th>Concepto / Cliente</th>
            <th>Medio de Pago</th>
            <th>Valor Ingresado</th>
          </tr>
        </thead>
        <tbody>
          {incomes.map((inc) => (
            <tr key={inc.id}>
              <td style={{ fontWeight: 800 }}>{inc.code || inc.id}</td>
              <td>{formatDateTimeLabel(inc.date || inc.createdAt)}</td>
              <td>{inc.concept || inc.customerName || 'Recaudo comercial'}</td>
              <td>{inc.paymentMethod || inc.channel || 'Efectivo'}</td>
              <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                {formatCop(inc.amount)}
              </td>
            </tr>
          ))}
          {incomes.length === 0 && (
            <tr>
              <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                Sin ingresos registrados en este filtro.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    );
  }

  return (
    <table className="pk-table">
      <thead>
        <tr>
          <th>Código</th>
          <th>Fecha</th>
          <th>Cuenta / Banco</th>
          <th>Concepto</th>
          <th>Tipo</th>
          <th>Monto</th>
        </tr>
      </thead>
      <tbody>
        {bankMovements.map((bm) => (
          <tr key={bm.id}>
            <td style={{ fontWeight: 800 }}>{bm.code || bm.id}</td>
            <td>{formatDateTimeLabel(bm.date)}</td>
            <td>{bm.accountName || bm.bankName || 'Cuenta Empresarial'}</td>
            <td>{bm.concept || bm.reference || 'Movimiento'}</td>
            <td>{bm.movementType || bm.type || 'CONCILIACIÓN'}</td>
            <td style={{ fontWeight: 800 }}>{formatCop(bm.amount)}</td>
          </tr>
        ))}
        {bankMovements.length === 0 && (
          <tr>
            <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
              No hay movimientos bancarios registrados.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
};
