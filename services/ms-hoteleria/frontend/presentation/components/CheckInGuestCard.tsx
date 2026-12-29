import React from 'react';
import { PkSelect } from '@platform/ui-sdk';
import type { GuestOption, GuestProfileType } from '../../domain/models';

export interface CheckInGuestCardProps {
  readonly guestProfileType: GuestProfileType;
  readonly hasCustomerDirectory: boolean;
  readonly effectiveManualMode: boolean;
  readonly customers: GuestOption[];
  readonly selectedGuestId: string;
  readonly manualGuestName: string;
  readonly manualGuestDoc: string;
  readonly companionsCount: string;
  readonly corporateCompanyRef: string;
  readonly onToggleManualGuest: () => void;
  readonly onSelectGuestId: (id: string) => void;
  readonly onManualGuestNameChange: (val: string) => void;
  readonly onManualGuestDocChange: (val: string) => void;
  readonly onCompanionsCountChange: (val: string) => void;
  readonly onCorporateCompanyRefChange: (val: string) => void;
}

export const CheckInGuestCard: React.FC<CheckInGuestCardProps> = ({
  guestProfileType,
  hasCustomerDirectory,
  effectiveManualMode,
  customers,
  selectedGuestId,
  manualGuestName,
  manualGuestDoc,
  companionsCount,
  corporateCompanyRef,
  onToggleManualGuest,
  onSelectGuestId,
  onManualGuestNameChange,
  onManualGuestDocChange,
  onCompanionsCountChange,
  onCorporateCompanyRefChange,
}) => {
  const titularLabel =
    guestProfileType === 'corporativo'
      ? 'Empresa / Convenio'
      : guestProfileType === 'familiar'
        ? 'Grupo Familiar'
        : 'Huésped Ejecutivo';

  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">3. Registro del Titular ({titularLabel})</div>
        {hasCustomerDirectory && (
          <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onToggleManualGuest}>
            {effectiveManualMode ? '📋 Elegir de Directorio Clientes' : '✍️ Ingresar Huésped Directo'}
          </button>
        )}
      </div>
      <div className="pk-card-body">
        <div className="pk-form-grid cols-2">
          {effectiveManualMode ? (
            <>
              <div className="pk-field">
                <label>
                  {guestProfileType === 'corporativo'
                    ? 'Huésped / Funcionario Autorizado *'
                    : 'Nombre Completo del Huésped *'}
                </label>
                <input
                  required
                  value={manualGuestName}
                  onChange={(e) => onManualGuestNameChange(e.target.value)}
                  placeholder="Ej: Carolina Gómez / Ejecutivo Asignado"
                />
              </div>
              <div className="pk-field">
                <label>
                  {guestProfileType === 'corporativo' ? 'NIT Corporativo / Documento' : 'Documento / Pasaporte'}
                </label>
                <input
                  value={manualGuestDoc}
                  onChange={(e) => onManualGuestDocChange(e.target.value)}
                  placeholder={guestProfileType === 'corporativo' ? 'Ej: 900.412.890-1' : 'Ej: 1.037.614.920'}
                />
              </div>
            </>
          ) : (
            <div className="pk-col-span-full">
              <PkSelect
                label="Huésped / Empresa Registrada *"
                items={customers}
                value={selectedGuestId}
                onChange={onSelectGuestId}
                getValue={(c) => c.id}
                getLabel={(c) => `${c.name}${c.nit ? ` (${c.nit})` : ''}`}
                searchable
              />
            </div>
          )}

          {guestProfileType === 'familiar' && (
            <div className="pk-field pk-col-span-full">
              <label>Número Estimado de Huéspedes en la Suite</label>
              <input
                type="number"
                min="1"
                max="10"
                value={companionsCount}
                onChange={(e) => onCompanionsCountChange(e.target.value)}
              />
            </div>
          )}

          {guestProfileType === 'corporativo' && effectiveManualMode && (
            <div className="pk-field pk-col-span-full">
              <label>Empresa o Referencia de Convenio</label>
              <input
                value={corporateCompanyRef}
                onChange={(e) => onCorporateCompanyRefChange(e.target.value)}
                placeholder="Ej: Constructora Andina S.A.S. — Orden Viáticos"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
