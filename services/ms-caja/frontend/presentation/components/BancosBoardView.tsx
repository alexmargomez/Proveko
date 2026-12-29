import React from 'react';
import { PkKanbanBoard, PkPrintButton, PkTicketCard, formatCop } from '@platform/ui-sdk';
import type { BankMovement } from '../../domain/models';
import { buildBankReceiptPayload } from '../../domain/documents';

export interface BancosBoardViewProps {
  readonly movements: readonly BankMovement[];
}

export const BancosBoardView: React.FC<BancosBoardViewProps> = ({ movements }) => {
  const ingresos = movements.filter((m) => m.movementType === 'Ingreso');
  const egresos = movements.filter((m) => m.movementType === 'Egreso');

  return (
    <PkKanbanBoard
      columns={[
        {
          key: 'bank_in',
          title: '🟢 Consignaciones y Entradas Digitales',
          dotColor: 'emerald',
          count: ingresos.length,
          emptyText: 'Sin consignaciones bancarias en este criterio',
          children: ingresos.map((m) => (
            <PkTicketCard
              key={m.id}
              code={m.id}
              timeAgo={m.date}
              channelBadge={{ label: 'Consignación / ACH', tone: 'emerald' }}
              title={m.concept}
              subtitle={m.accountName}
              metaLine={m.reference ? `🔗 Aprobación: ${m.reference}` : undefined}
              totalLabel="ENTRADA CONCILIADA"
              totalValue={`+${formatCop(m.amount)}`}
              statusPill={{ label: 'En Extracto', tone: 'emerald' }}
              secondaryActions={
                <PkPrintButton label="🖨️ Soporte" payload={buildBankReceiptPayload(m)} />
              }
            />
          )),
        },
        {
          key: 'bank_out',
          title: '🔴 Giros y Dispersiones Bancarias',
          dotColor: 'rose',
          count: egresos.length,
          emptyText: 'Sin giros o salidas bancarias registradas',
          children: egresos.map((m) => (
            <PkTicketCard
              key={m.id}
              code={m.id}
              timeAgo={m.date}
              channelBadge={{ label: 'Giro / Pago', tone: 'coral' }}
              title={m.concept}
              subtitle={m.accountName}
              metaLine={m.reference ? `🔗 Referencia: ${m.reference}` : undefined}
              totalLabel="SALIDA CONCILIADA"
              totalValue={`-${formatCop(m.amount)}`}
              statusPill={{ label: 'Debitado en Banco', tone: 'rose' }}
              secondaryActions={
                <PkPrintButton label="🖨️ Soporte" payload={buildBankReceiptPayload(m)} />
              }
            />
          )),
        },
      ]}
    />
  );
};
