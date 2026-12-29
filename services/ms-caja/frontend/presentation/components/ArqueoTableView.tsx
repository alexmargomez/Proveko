import React from 'react';
import { FeatureGate, PkPrintButton, formatCop } from '@platform/ui-sdk';
import type { CashIncome, Expense } from '../../domain/models';
import {
  buildExpenseReceiptPayload,
  buildIncomeReceiptPayload,
} from '../../domain/documents';

export interface ArqueoTableViewProps {
  readonly cajaPill: string;
  readonly filteredIncomes: readonly CashIncome[];
  readonly filteredExpenses: readonly Expense[];
  readonly busy: boolean;
  readonly onRequestDeleteExpense: (expense: Expense) => void;
}

export const ArqueoTableView: React.FC<ArqueoTableViewProps> = ({
  cajaPill,
  filteredIncomes,
  filteredExpenses,
  busy,
  onRequestDeleteExpense,
}) => (
  <div className="pk-card-body">
    <div className="pk-stack">
      {cajaPill !== 'EXPENSE' && (
        <div>
          <div className="pk-card-title" style={{ marginBottom: 12 }}>
            💵 Ingresos de Caja y Ventas POS ({filteredIncomes.length})
          </div>
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Documento / Recibo</th>
                  <th>Fecha</th>
                  <th>Origen</th>
                  <th>Concepto</th>
                  <th>Medio de Pago</th>
                  <th className="num">Monto</th>
                  <th>Soporte</th>
                </tr>
              </thead>
              <tbody>
                {filteredIncomes.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 24 }}
                    >
                      No hay ingresos de ventas POS ni aperturas manuales para este filtro.
                    </td>
                  </tr>
                ) : (
                  filteredIncomes.map((inc) => {
                    const isPos = inc.source === 'POS';
                    return (
                      <tr key={`${inc.source || 'CAJA'}-${inc.id}`}>
                        <td>
                          <span className={`pk-badge ${isPos ? 'pk-badge-blue' : 'pk-badge-emerald'}`}>
                            {inc.id}
                          </span>
                        </td>
                        <td>{inc.date}</td>
                        <td>
                          <span className={`pk-badge ${isPos ? 'pk-badge-blue' : 'pk-badge-slate'}`}>
                            {isPos ? 'Venta POS' : 'Caja Manual'}
                          </span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{inc.category}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>
                            {inc.description}
                          </div>
                        </td>
                        <td>{inc.paymentMethod}</td>
                        <td className="num" style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                          +{formatCop(inc.amount)}
                        </td>
                        <td>
                          <PkPrintButton label="🖨️ Recibo" payload={buildIncomeReceiptPayload(inc)} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {cajaPill !== 'INCOME' && (
        <div>
          <div className="pk-card-title" style={{ marginBottom: 12 }}>
            📤 Comprobantes de Egreso y Gastos ({filteredExpenses.length})
          </div>
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Consecutivo</th>
                  <th>Fecha</th>
                  <th>Categoría / Concepto</th>
                  <th>Fuente</th>
                  <th className="num">Valor</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 24 }}
                    >
                      No hay gastos registrados para el filtro seleccionado.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => (
                    <tr key={exp.id}>
                      <td>
                        <span className="pk-badge pk-badge-slate">{exp.id}</span>
                      </td>
                      <td>{exp.date}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{exp.category}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>
                          {exp.description} · Resp: {exp.responsible}
                        </div>
                      </td>
                      <td>{exp.paymentSource}</td>
                      <td className="num" style={{ fontWeight: 800, color: 'var(--pk-rose)' }}>
                        -{formatCop(exp.amount)}
                      </td>
                      <td>
                        <div className="pk-row-actions">
                          <FeatureGate module="arqueo_gastos" feature="impresion_egreso">
                            <PkPrintButton
                              label="🖨️ Comprobante"
                              payload={buildExpenseReceiptPayload(exp)}
                            />
                          </FeatureGate>
                          <button
                            type="button"
                            className="pk-btn pk-btn-danger pk-btn-sm"
                            disabled={busy}
                            onClick={() => onRequestDeleteExpense(exp)}
                          >
                            Anular
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  </div>
);
