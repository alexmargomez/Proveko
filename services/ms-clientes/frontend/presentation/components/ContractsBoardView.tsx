import React from 'react';
import { PkPrintButton, PkProgressBar, PkTicketCard, formatCop } from '@platform/ui-sdk';
import type { Contract } from '../../domain/models';
import { buildContractPrintPayload } from '../../domain/printPayloads';
import { computeContractExecution } from '../../domain/rules';

export interface ContractsBoardViewProps {
  readonly contracts: readonly Contract[];
}

export const ContractsBoardView: React.FC<ContractsBoardViewProps> = ({ contracts }) => (
  <div className="pk-cards-showcase">
    {contracts.map((cnt) => {
      const { execPct, barTone } = computeContractExecution(cnt);
      return (
        <PkTicketCard
          key={cnt.id}
          code={cnt.code}
          timeAgo={cnt.entityNit ? `NIT ${cnt.entityNit}` : 'Convenio Marco'}
          channelBadge={{ label: `🏷️ ${cnt.tariffName || 'Tarifa General'}`, tone: 'blue' }}
          title={cnt.name}
          items={[
            { name: 'Tope Presupuestal', amount: formatCop(cnt.budgetCeiling) },
            { name: 'Consumo Acumulado', amount: formatCop(cnt.consumedAmount) },
          ]}
          extraBody={
            <PkProgressBar
              label="Ejecución de Tope Contratado"
              valueLabel={`${Math.round(execPct)}% ejecutado`}
              pct={execPct}
              tone={barTone}
            />
          }
          totalLabel="SALDO DISPONIBLE"
          totalValue={formatCop(cnt.availableBalance)}
          statusPill={{
            label: cnt.availableBalance > 0 ? 'Vigente con Cupo' : 'Tope Agotado',
            tone: cnt.availableBalance > 0 ? 'emerald' : 'rose',
          }}
          secondaryActions={
            <PkPrintButton
              label="🖨️ Emitir Certificado"
              payload={buildContractPrintPayload(cnt, formatCop)}
            />
          }
        />
      );
    })}
  </div>
);
