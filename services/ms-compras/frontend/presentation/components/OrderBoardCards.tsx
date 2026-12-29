import React from 'react';
import { PkPrintButton, PkTicketCard, formatCop } from '@platform/ui-sdk';
import { buildOrderPrintPayload } from '../../domain/documents';
import type { PurchaseOrder } from '../../domain/models';
import { isOrderCreditCxP } from '../../domain/rules';

export interface OrderBoardCardsProps {
  readonly orders: readonly PurchaseOrder[];
  readonly cajaEnabled: boolean;
  readonly onConciliateTreasury: (ord: PurchaseOrder) => void;
}

export const OrderBoardCards: React.FC<OrderBoardCardsProps> = ({
  orders,
  cajaEnabled,
  onConciliateTreasury,
}) => {
  if (orders.length === 0) {
    return (
      <div className="pk-kanban-empty">
        No existen órdenes de compra registradas bajo la modalidad seleccionada.
      </div>
    );
  }

  return (
    <div className="pk-cards-showcase">
      {orders.map((ord) => {
        const isCxP = isOrderCreditCxP(ord);
        return (
          <PkTicketCard
            key={ord.id}
            code={ord.code}
            timeAgo={ord.createdAt}
            channelBadge={{
              label: isCxP ? '🏦 Crédito CxP' : '💵 Contado',
              tone: isCxP ? 'amber' : 'emerald',
            }}
            title={ord.supplierName}
            subtitle={`NIT ${ord.supplierNit} · Cód: ${ord.supplierCode}`}
            metaLine={`🏢 Destino: ${ord.warehouseName}`}
            items={[
              {
                qty: ord.qty,
                name: `${ord.productCode ? `[${ord.productCode}] ` : ''}${ord.productName}`,
                amount: formatCop(ord.totalCost),
              },
              {
                name: 'Costo Unitario Negociado',
                amount: formatCop(ord.unitCost),
              },
            ]}
            totalLabel="TOTAL ORDEN"
            totalValue={formatCop(ord.totalCost)}
            processNodes={[
              {
                step: 1,
                label: '1. Orden Emitida',
                sublabel: ord.code,
                status: 'done',
              },
              {
                step: 2,
                label: '2. Ingreso Bodega',
                sublabel: ord.inventorySynced ? 'Kardex OK' : 'Documental',
                status: 'done',
              },
              {
                step: 3,
                label: '3. Pago / CxP',
                sublabel: isCxP ? 'CxP Activa' : 'Liquidada',
                status: isCxP ? 'active' : 'done',
              },
            ]}
            statusPill={{
              label: ord.inventorySynced ? 'Sincronizada con Almacén' : ord.status || 'Emitida',
              tone: isCxP ? 'amber' : 'emerald',
            }}
            primaryAction={
              isCxP && cajaEnabled
                ? {
                    label: '🏦 Conciliar Giro en Tesorería',
                    tone: 'amber',
                    onClick: () => onConciliateTreasury(ord),
                  }
                : undefined
            }
            secondaryActions={
              <PkPrintButton label="🖨️ Imprimir Orden" payload={buildOrderPrintPayload(ord)} />
            }
          />
        );
      })}
    </div>
  );
};
