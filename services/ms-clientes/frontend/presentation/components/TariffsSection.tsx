import React from 'react';
import { PkTicketCard } from '@platform/ui-sdk';
import type { DisplayMode, Tariff } from '../../domain/models';

export interface TariffsSectionProps {
  readonly tariffs: readonly Tariff[];
  readonly displayMode: DisplayMode;
  readonly onCreateTariff: () => void;
}

export const TariffsSection: React.FC<TariffsSectionProps> = ({
  tariffs,
  displayMode,
  onCreateTariff,
}) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">🏷️ Escalas Tarifarias y Descuentos Oficiales ({tariffs.length})</div>
      <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onCreateTariff}>
        + Registrar Tarifa
      </button>
    </div>
    <div className="pk-card-body">
      {displayMode === 'board' ? (
        <div className="pk-cards-showcase">
          {tariffs.map((t) => (
            <PkTicketCard
              key={t.id}
              code={t.code}
              channelBadge={{ label: `-${t.discountPct}% Dto.`, tone: 'purple' }}
              title={t.name}
              subtitle="Aplicable automáticamente a terceros y convenios vinculados"
              totalLabel="DESCUENTO COMERCIAL"
              totalValue={`${t.discountPct}%`}
              statusPill={{ label: 'Tarifa Activa', tone: 'emerald' }}
            />
          ))}
        </div>
      ) : (
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Tarifa</th>
                <th className="num">Descuento</th>
              </tr>
            </thead>
            <tbody>
              {tariffs.map((t) => (
                <tr key={t.id}>
                  <td>
                    <strong>{t.code}</strong>
                  </td>
                  <td>{t.name}</td>
                  <td className="num">
                    <span className="pk-badge pk-badge-blue">{t.discountPct}%</span>
                  </td>
                </tr>
              ))}
              {tariffs.length === 0 && (
                <tr>
                  <td colSpan={3} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                    No hay tarifas comerciales registradas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  </div>
);
