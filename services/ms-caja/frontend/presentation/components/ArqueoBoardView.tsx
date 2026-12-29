import React from 'react';
import {
  FeatureGate,
  PkKanbanBoard,
  PkPrintButton,
  PkTicketCard,
  formatCop,
} from '@platform/ui-sdk';
import type { BankMovement, CashIncome, Expense } from '../../domain/models';
import {
  buildBankReceiptPayload,
  buildExpenseReceiptPayload,
  buildIncomeReceiptPayload,
} from '../../domain/documents';

export interface ArqueoBoardViewProps {
  readonly filteredCashDrawerIncomes: readonly CashIncome[];
  readonly filteredExpenses: readonly Expense[];
  readonly filteredDigitalPosIncomes: readonly CashIncome[];
  readonly filteredVaultBankMovements: readonly BankMovement[];
  readonly hasBancosModule: boolean;
  readonly busy: boolean;
  readonly onRequestDeleteExpense: (expense: Expense) => void;
}

export const ArqueoBoardView: React.FC<ArqueoBoardViewProps> = ({
  filteredCashDrawerIncomes,
  filteredExpenses,
  filteredDigitalPosIncomes,
  filteredVaultBankMovements,
  hasBancosModule,
  busy,
  onRequestDeleteExpense,
}) => (
  <PkKanbanBoard
    columns={[
      {
        key: 'lane_incomes',
        title: '🟢 Ingresos Efectivo y Aperturas',
        dotColor: 'emerald',
        count: filteredCashDrawerIncomes.length,
        emptyText: 'Sin ventas en efectivo ni recibos de ingreso en este filtro',
        children: filteredCashDrawerIncomes.map((inc) => {
          const isPos = inc.source === 'POS';
          return (
            <PkTicketCard
              key={`${inc.source || 'CAJA'}-${inc.id}`}
              code={inc.id}
              timeAgo={inc.date}
              channelBadge={{
                label: isPos ? 'Factura POS' : inc.category,
                tone: isPos ? 'blue' : 'emerald',
              }}
              title={inc.description}
              subtitle={`👤 ${inc.responsible || 'Caja Principal'}`}
              paymentLabel={inc.paymentMethod}
              totalLabel={isPos ? 'RECAUDO POS EFECTIVO' : 'INGRESO REGISTRADO'}
              totalValue={`+${formatCop(inc.amount)}`}
              statusPill={{ label: 'En Gaveta Activa', tone: 'emerald' }}
              secondaryActions={
                <PkPrintButton label="🖨️ Recibo" payload={buildIncomeReceiptPayload(inc)} />
              }
            />
          );
        }),
      },
      {
        key: 'lane_expenses',
        title: '🔴 Egresos y Gastos Operativos',
        dotColor: 'rose',
        count: filteredExpenses.length,
        emptyText: 'Sin comprobantes de salida de efectivo en el turno',
        children: filteredExpenses.map((exp) => (
          <PkTicketCard
            key={exp.id}
            code={exp.id}
            timeAgo={exp.date}
            channelBadge={{ label: exp.category, tone: 'coral' }}
            title={exp.description}
            subtitle={`👤 Autoriza: ${exp.responsible || 'Caja Principal'}`}
            paymentLabel={exp.paymentSource}
            totalLabel="SALIDA DE CAJA"
            totalValue={`-${formatCop(exp.amount)}`}
            statusPill={{ label: 'Egreso Contabilizado', tone: 'rose' }}
            secondaryActions={
              <>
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
              </>
            }
          />
        )),
      },
      ...(hasBancosModule
        ? [
            {
              key: 'lane_banks',
              title: '🔵 Medios Digitales y Bancos',
              dotColor: 'blue' as const,
              count: filteredDigitalPosIncomes.length + filteredVaultBankMovements.length,
              emptyText: 'Sin pagos digitales POS ni movimientos bancarios en este filtro',
              children: (
                <>
                  {filteredDigitalPosIncomes.map((inc) => (
                    <PkTicketCard
                      key={`POS-DIG-${inc.id}`}
                      code={inc.id}
                      timeAgo={inc.date}
                      channelBadge={{ label: 'Factura POS Digital', tone: 'blue' }}
                      title={inc.description}
                      subtitle={inc.paymentMethod}
                      totalLabel="RECAUDO DIGITAL POS"
                      totalValue={`+${formatCop(inc.amount)}`}
                      statusPill={{ label: 'Liquidación Digital', tone: 'blue' }}
                      secondaryActions={
                        <PkPrintButton label="🖨️ Recibo" payload={buildIncomeReceiptPayload(inc)} />
                      }
                    />
                  ))}
                  {filteredVaultBankMovements.map((m) => {
                    const isIn = m.movementType === 'Ingreso';
                    return (
                      <PkTicketCard
                        key={m.id}
                        code={m.id}
                        timeAgo={m.date}
                        channelBadge={{
                          label: m.movementType,
                          tone: isIn ? 'blue' : 'amber',
                        }}
                        title={m.concept}
                        subtitle={m.accountName}
                        metaLine={m.reference ? `🔗 Ref: ${m.reference}` : undefined}
                        totalLabel={isIn ? 'CONSIGNACIÓN' : 'GIRO BANCARIO'}
                        totalValue={`${isIn ? '+' : '-'}${formatCop(m.amount)}`}
                        statusPill={{ label: 'Conciliado', tone: 'blue' }}
                        secondaryActions={
                          <PkPrintButton label="🖨️ Soporte" payload={buildBankReceiptPayload(m)} />
                        }
                      />
                    );
                  })}
                </>
              ),
            },
          ]
        : []),
    ]}
  />
);
