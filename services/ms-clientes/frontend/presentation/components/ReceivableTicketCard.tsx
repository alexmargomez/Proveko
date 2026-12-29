import React from 'react';
import { PkPrintButton, PkProgressBar, PkTicketCard, formatCop } from '@platform/ui-sdk';
import type { Receivable } from '../../domain/models';
import { buildReceivablePrintPayload } from '../../domain/printPayloads';
import { computeReceivableProgress } from '../../domain/rules';

export interface ReceivableTicketCardProps {
  readonly receivable: Receivable;
  readonly busy: boolean;
  readonly onOpenAbono: (receivable: Receivable) => void;
}

export const ReceivableTicketCard: React.FC<ReceivableTicketCardProps> = ({
  receivable: inv,
  busy,
  onOpenAbono,
}) => {
  const { paid, paidPct, abonosCount } = computeReceivableProgress(inv);

  return (
    <PkTicketCard
      code={inv.invoiceNumber}
      timeAgo={`Emitida: ${inv.issueDate}`}
      channelBadge={{
        label: abonosCount > 0 ? `${abonosCount} abono(s)` : 'Saldo íntegro',
        tone: abonosCount > 0 ? 'blue' : 'amber',
      }}
      title={inv.customerName}
      subtitle={`NIT ${inv.customerNit}`}
      items={[
        { name: 'Total Facturado', amount: formatCop(inv.invoiceTotal) },
        { name: 'Total Abonado', amount: formatCop(paid) },
      ]}
      extraBody={
        <PkProgressBar
          label="Avance de Recaudo"
          valueLabel={`${Math.round(paidPct)}% cubierto`}
          pct={paidPct}
          tone={paidPct >= 60 ? 'emerald' : paidPct > 0 ? 'blue' : 'amber'}
        />
      }
      totalLabel="SALDO POR COBRAR"
      totalValue={formatCop(inv.pendingBalance)}
      statusPill={{
        label: abonosCount > 0 ? 'Recaudo Parcial' : 'Pendiente de Pago',
        tone: abonosCount > 0 ? 'blue' : 'amber',
      }}
      primaryAction={{
        label: '💳 Registrar Abono CxC',
        tone: 'emerald',
        onClick: () => onOpenAbono(inv),
        disabled: busy,
      }}
      secondaryActions={
        <PkPrintButton
          label="🖨️ Estado de Cuenta"
          payload={buildReceivablePrintPayload(inv, formatCop)}
        />
      }
    />
  );
};
