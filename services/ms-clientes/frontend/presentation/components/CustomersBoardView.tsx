import React from 'react';
import { FeatureGate, PkPrintButton, PkProgressBar, PkTicketCard, formatCop } from '@platform/ui-sdk';
import type { Customer } from '../../domain/models';
import { buildCustomerPrintPayload } from '../../domain/printPayloads';
import { computeCustomerCreditUsage } from '../../domain/rules';

export interface CustomersBoardViewProps {
  readonly customers: readonly Customer[];
  readonly busy: boolean;
  readonly canBill: boolean;
  readonly onQuickDebtAction: (customer: Customer) => void;
  readonly onBillCustomer: (customer: Customer) => void;
  readonly onRequestDelete: (customer: Customer) => void;
}

export const CustomersBoardView: React.FC<CustomersBoardViewProps> = ({
  customers,
  busy,
  canBill,
  onQuickDebtAction,
  onBillCustomer,
  onRequestDelete,
}) => {
  if (customers.length === 0) {
    return (
      <div className="pk-kanban-empty">
        No existen terceros comerciales que coincidan con el filtro seleccionado.
      </div>
    );
  }

  return (
    <div className="pk-cards-showcase">
      {customers.map((c) => {
        const { hasDebt, usagePct, barTone } = computeCustomerCreditUsage(c);

        return (
          <PkTicketCard
            key={c.id}
            code={c.code}
            timeAgo={`NIT ${c.nit}`}
            channelBadge={
              c.contractCode
                ? { label: `🤝 ${c.contractCode}`, tone: 'blue' }
                : { label: 'Particular', tone: 'slate' }
            }
            title={c.name}
            subtitle={`📍 ${c.address || 'Ubicación comercial general'} · 📞 ${c.phone || 'Sin teléfono'}`}
            metaLine={`✉️ ${c.email || 'Sin correo'} · 🏷️ ${c.tariffName || 'Tarifa estándar'}`}
            extraBody={
              <FeatureGate module="cartera_cxc" feature="cupo_credito_control">
                <PkProgressBar
                  label="Cupo usado vs Cupo autorizado"
                  valueLabel={`${formatCop(c.currentDebt)} / ${formatCop(c.creditLimit)}`}
                  pct={usagePct}
                  tone={barTone}
                />
              </FeatureGate>
            }
            totalLabel="SALDO EN CARTERA"
            totalValue={formatCop(c.currentDebt)}
            statusPill={
              hasDebt
                ? { label: 'Con Cartera Activa', tone: 'amber' }
                : { label: 'Cuenta al Día', tone: 'emerald' }
            }
            primaryAction={
              hasDebt
                ? {
                    label: '💳 Registrar Abono CxC',
                    tone: 'amber',
                    onClick: () => onQuickDebtAction(c),
                    disabled: busy,
                  }
                : {
                    label: '🧾 Ir a Facturar',
                    tone: 'emerald',
                    onClick: () => onBillCustomer(c),
                    disabled: busy,
                  }
            }
            secondaryActions={
              <>
                <div className="pk-row-actions">
                  {hasDebt && canBill && (
                    <button
                      type="button"
                      className="pk-btn pk-btn-outline pk-btn-sm"
                      onClick={() => onBillCustomer(c)}
                    >
                      🧾 Facturar
                    </button>
                  )}
                  <PkPrintButton label="🖨️ Ficha" payload={buildCustomerPrintPayload(c, formatCop)} />
                </div>
                <button
                  type="button"
                  className="pk-btn pk-btn-danger pk-btn-sm"
                  disabled={busy}
                  onClick={() => onRequestDelete(c)}
                >
                  Eliminar
                </button>
              </>
            }
          />
        );
      })}
    </div>
  );
};
