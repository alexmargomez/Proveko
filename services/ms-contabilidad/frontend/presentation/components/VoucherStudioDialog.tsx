import React, { useMemo } from 'react';
import {
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkSelect,
  PkSimpleSelect,
  formatCop,
} from '@platform/ui-sdk';
import {
  COST_CENTER_OPTIONS,
  VOUCHER_TYPE_OPTIONS,
  type DraftVoucherLine,
  type PucAccount,
  type RemoteCustomer,
} from '../../domain/models';
import {
  computeClientNitDv,
  computeDraftVoucherTotals,
  makeDraftLine,
  type VoucherTemplateKind,
} from '../../domain/rules';
import { VoucherLinesEditorTable } from './VoucherLinesEditorTable';

interface VoucherStudioDialogProps {
  open: boolean;
  nextVoucherCode: string;
  accounts: PucAccount[];
  customers: RemoteCustomer[];
  busy: boolean;
  voucherType: string;
  voucherPeriodYm: string;
  costCenter: string;
  thirdPartyId: string;
  thirdPartyName: string;
  thirdPartyNit: string;
  concept: string;
  lines: DraftVoucherLine[];
  onClose: () => void;
  onApplyTemplate: (template: VoucherTemplateKind) => void;
  onVoucherTypeChange: (val: string) => void;
  onVoucherPeriodYmChange: (val: string) => void;
  onCostCenterChange: (val: string) => void;
  onSelectCustomer: (custId: string) => void;
  onThirdPartyNameChange: (val: string) => void;
  onThirdPartyNitChange: (val: string) => void;
  onConceptChange: (val: string) => void;
  onLinesChange: React.Dispatch<React.SetStateAction<DraftVoucherLine[]>>;
  onOpenNewPucAccount: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const VoucherStudioDialog: React.FC<VoucherStudioDialogProps> = ({
  open,
  nextVoucherCode,
  accounts,
  customers,
  busy,
  voucherType,
  voucherPeriodYm,
  costCenter,
  thirdPartyId,
  thirdPartyName,
  thirdPartyNit,
  concept,
  lines,
  onClose,
  onApplyTemplate,
  onVoucherTypeChange,
  onVoucherPeriodYmChange,
  onCostCenterChange,
  onSelectCustomer,
  onThirdPartyNameChange,
  onThirdPartyNitChange,
  onConceptChange,
  onLinesChange,
  onOpenNewPucAccount,
  onSubmit,
}) => {
  const { sumDebits, sumCredits, diffBalance, isBalanced } = useMemo(
    () => computeDraftVoucherTotals(lines),
    [lines]
  );
  const nitPreview = useMemo(() => computeClientNitDv(thirdPartyNit), [thirdPartyNit]);
  const findAccIdByCode = (code: string) =>
    accounts.find((a) => a.code === code)?.id || accounts[0]?.id || '';

  const handleAutoBalanceDifference = () => {
    if (Math.abs(diffBalance) < 0.01) return;
    if (diffBalance > 0) {
      onLinesChange((prev) => [
        ...prev,
        makeDraftLine(findAccIdByCode('111005'), '', String(diffBalance), 'Contrapartida de cuadre'),
      ]);
    } else {
      onLinesChange((prev) => [
        ...prev,
        makeDraftLine(findAccIdByCode('513530'), String(Math.abs(diffBalance)), '', 'Contrapartida de cuadre'),
      ]);
    }
  };

  return (
    <PkFullscreenDialog
      open={open}
      title={`Estudio de Asiento Contable Multi-Línea (${nextVoucherCode})`}
      subtitle="Registra causaciones compuestas con múltiples cuentas PUC, IVA, Retefuente, ReteICA y verificación automática de partida doble."
      badge={{
        label: isBalanced ? 'CUADRADO EN PARTIDA DOBLE' : 'PENDIENTE DE CUADRE',
        tone: isBalanced ? 'emerald' : 'amber',
      }}
      onClose={onClose}
      footerLeft={
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>SUMA DÉBITOS</div>
            <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--pk-navy)' }}>
              {formatCop(sumDebits)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>SUMA CRÉDITOS</div>
            <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--pk-navy)' }}>
              {formatCop(sumCredits)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>DIFERENCIA</div>
            <div style={{ fontSize: 16, fontWeight: 900, color: isBalanced ? 'var(--pk-emerald)' : 'var(--pk-rose)' }}>
              {formatCop(Math.abs(diffBalance))}
            </div>
          </div>
        </div>
      }
      footerActions={
        <>
          {Math.abs(diffBalance) >= 0.01 && (
            <button type="button" className="pk-btn pk-btn-amber" onClick={handleAutoBalanceDifference}>
              Autocuadrar Diferencia ({formatCop(Math.abs(diffBalance))})
            </button>
          )}
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose}>
            Cancelar
          </button>
          <button
            type="submit"
            form="compound-voucher-studio-form"
            className="pk-btn pk-btn-primary"
            disabled={busy || !isBalanced}
          >
            {busy ? 'Asentando...' : `Asentar Comprobante ${nextVoucherCode}`}
          </button>
        </>
      }
    >
      <form id="compound-voucher-studio-form" onSubmit={onSubmit} className="pk-stack">
        <div className="pk-card">
          <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 10 }}>
            <div className="pk-card-title">1. Encabezado del Comprobante y Plantillas Rápidas</div>
            <div className="pk-row-actions">
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => onApplyTemplate('venta_iva')}>
                Plantilla Venta + IVA
              </button>
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => onApplyTemplate('honorarios')}>
                Plantilla Honorarios + Retenciones
              </button>
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => onApplyTemplate('compra_inv')}>
                Plantilla Compra Inventario
              </button>
            </div>
          </div>
          <div className="pk-card-body">
            <div className="pk-form-grid cols-2">
              <PkAutoCodeInput label="Consecutivo" value={nextVoucherCode} />
              <PkSimpleSelect label="Tipo de Comprobante *" value={voucherType} onChange={onVoucherTypeChange} options={VOUCHER_TYPE_OPTIONS} />
              <div className="pk-field">
                <label>Periodo Contable (AAAA-MM) *</label>
                <input type="month" required value={voucherPeriodYm} onChange={(e) => onVoucherPeriodYmChange(e.target.value)} />
              </div>
              <PkSimpleSelect label="Centro de Costo" value={costCenter} onChange={onCostCenterChange} options={COST_CENTER_OPTIONS} />
              {customers.length > 0 && (
                <PkSelect
                  label="Cargar Tercero del Directorio (Opcional)"
                  items={customers}
                  value={thirdPartyId}
                  onChange={onSelectCustomer}
                  getValue={(c) => c.id}
                  getLabel={(c) => `${c.name} (${c.nit})`}
                  searchable
                />
              )}
              <div className="pk-field">
                <label>Razón Social / Nombre del Tercero *</label>
                <input required value={thirdPartyName} onChange={(e) => onThirdPartyNameChange(e.target.value)} placeholder="Ej: Consultores Tributarios S.A.S." />
              </div>
              <div className="pk-field">
                <label>
                  NIT / Documento Tercero{' '}
                  {nitPreview.dv && <span style={{ color: 'var(--pk-emerald)', fontWeight: 800 }}>(Módulo 11: {nitPreview.formatted})</span>}
                </label>
                <input value={thirdPartyNit} onChange={(e) => onThirdPartyNitChange(e.target.value)} placeholder="Ej: 800197268" />
              </div>
              <div className="pk-field pk-col-span-full">
                <label>Concepto General del Comprobante *</label>
                <input required value={concept} onChange={(e) => onConceptChange(e.target.value)} placeholder="Ej: Causación factura honorarios asesoría jurídica y contable mes actual" />
              </div>
            </div>
          </div>
        </div>

        <VoucherLinesEditorTable
          accounts={accounts}
          concept={concept}
          lines={lines}
          onLinesChange={onLinesChange}
          onOpenNewPucAccount={onOpenNewPucAccount}
        />
      </form>
    </PkFullscreenDialog>
  );
};
