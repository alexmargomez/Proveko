import React, { useMemo } from 'react';
import {
  PkFullscreenDialog,
  PkTypeCards,
  formatCop,
  type PkTypeCardOption,
} from '@platform/ui-sdk';
import type {
  BankMovementFormDraft,
  ExpenseFormDraft,
  IncomeFormDraft,
  TreasuryStudioMode,
} from '../../domain/models';
import {
  BankMovementFormSection,
  ExpenseFormSection,
  IncomeFormSection,
} from './TreasuryStudioForms';

export interface TreasuryStudioModalProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly mode: TreasuryStudioMode;
  readonly onModeChange: (mode: TreasuryStudioMode) => void;
  readonly onClose: () => void;
  readonly onSubmit: (e: React.FormEvent) => void;
  readonly hasArqueoModule: boolean;
  readonly hasBancosModule: boolean;
  readonly nextIncomeCode: string;
  readonly nextExpenseCode: string;
  readonly nextBankCode: string;
  readonly incomeDraft: IncomeFormDraft;
  readonly onIncomeDraftChange: (next: IncomeFormDraft) => void;
  readonly expenseDraft: ExpenseFormDraft;
  readonly onExpenseDraftChange: (next: ExpenseFormDraft) => void;
  readonly bankDraft: BankMovementFormDraft;
  readonly onBankDraftChange: (next: BankMovementFormDraft) => void;
}

export const TreasuryStudioModal: React.FC<TreasuryStudioModalProps> = ({
  open,
  busy,
  mode,
  onModeChange,
  onClose,
  onSubmit,
  hasArqueoModule,
  hasBancosModule,
  nextIncomeCode,
  nextExpenseCode,
  nextBankCode,
  incomeDraft,
  onIncomeDraftChange,
  expenseDraft,
  onExpenseDraftChange,
  bankDraft,
  onBankDraftChange,
}) => {
  const treasuryTypeOptions = useMemo<PkTypeCardOption[]>(() => {
    const opts: PkTypeCardOption[] = [];
    if (hasArqueoModule) {
      opts.push(
        {
          key: 'INGRESO',
          icon: '💵',
          title: 'Ingreso / Base de Apertura',
          description: 'Registra base inicial del turno, aportes de efectivo o recaudos manuales en gaveta.',
          badge: nextIncomeCode,
        },
        {
          key: 'EGRESO',
          icon: '📤',
          title: 'Egreso / Gasto con Soporte',
          description: 'Emite comprobante numerado de gasto operativo menor o anticipo con responsable.',
          badge: nextExpenseCode,
        }
      );
    }
    if (hasBancosModule) {
      opts.push({
        key: 'BANCO',
        icon: '🏦',
        title: 'Movimiento Bancario / Digital',
        description: 'Concilia consignaciones, transferencias empresariales, pagos QR o giros a proveedores.',
        badge: nextBankCode,
      });
    }
    return opts;
  }, [hasArqueoModule, hasBancosModule, nextIncomeCode, nextExpenseCode, nextBankCode]);

  const activeStudioCode =
    mode === 'INGRESO' ? nextIncomeCode : mode === 'EGRESO' ? nextExpenseCode : nextBankCode;

  const activeStudioAmount =
    mode === 'INGRESO'
      ? Number(incomeDraft.amount) || 0
      : mode === 'EGRESO'
      ? Number(expenseDraft.amount) || 0
      : Number(bankDraft.amount) || 0;

  return (
    <PkFullscreenDialog
      open={open}
      title="Estudio de Bóveda, Caja y Tesorería"
      subtitle="Selecciona la operación financiera a ejecutar en el turno actual con numeración oficial consecutiva."
      badge={{
        label: activeStudioCode,
        tone: mode === 'INGRESO' ? 'emerald' : mode === 'EGRESO' ? 'rose' : 'blue',
      }}
      onClose={onClose}
      subheader={
        <PkTypeCards
          label="Naturaleza del Comprobante de Tesorería"
          options={treasuryTypeOptions}
          value={mode}
          onChange={(key) => onModeChange(key as TreasuryStudioMode)}
        />
      }
      footerLeft={
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <span className="pk-badge pk-badge-blue">{activeStudioCode}</span>
          <span style={{ fontSize: 15, fontWeight: 900, color: '#0f172a' }}>
            Importe del Comprobante: {formatCop(activeStudioAmount)}
          </span>
        </div>
      }
      footerActions={
        <>
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button
            type="submit"
            form="pk-fs-treasury-form"
            className={`pk-btn ${
              mode === 'INGRESO' ? 'pk-btn-emerald' : mode === 'EGRESO' ? 'pk-btn-danger' : 'pk-btn-primary'
            }`}
            disabled={busy}
          >
            {busy
              ? 'Procesando...'
              : mode === 'INGRESO'
              ? '💵 Confirmar Ingreso en Caja'
              : mode === 'EGRESO'
              ? '📤 Emitir Comprobante de Egreso'
              : '🏦 Conciliar Movimiento Bancario'}
          </button>
        </>
      }
    >
      <form id="pk-fs-treasury-form" onSubmit={onSubmit} className="pk-stack">
        {mode === 'INGRESO' && (
          <IncomeFormSection
            nextCode={nextIncomeCode}
            draft={incomeDraft}
            onChange={onIncomeDraftChange}
          />
        )}
        {mode === 'EGRESO' && (
          <ExpenseFormSection
            nextCode={nextExpenseCode}
            draft={expenseDraft}
            onChange={onExpenseDraftChange}
          />
        )}
        {mode === 'BANCO' && (
          <BankMovementFormSection
            nextCode={nextBankCode}
            draft={bankDraft}
            onChange={onBankDraftChange}
          />
        )}
      </form>
    </PkFullscreenDialog>
  );
};
