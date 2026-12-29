import React from 'react';
import {
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkSelect,
  PkTypeCards,
  formatCop,
} from '@platform/ui-sdk';
import {
  CONTRACT_STUDIO_OPTIONS,
  type ContractStudioType,
  type Tariff,
} from '../../domain/models';
import type { ContractModalsState } from '../hooks/useContractModalsState';

export interface ContractStudioDialogProps {
  readonly modals: ContractModalsState;
  readonly nextContractCode: string;
  readonly nextTariffCode: string;
  readonly tariffs: Tariff[];
  readonly busy: boolean;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const ContractStudioDialog: React.FC<ContractStudioDialogProps> = ({
  modals,
  nextContractCode,
  nextTariffCode,
  tariffs,
  busy,
  onSubmit,
}) => (
  <PkFullscreenDialog
    open={modals.studioOpen}
    title="Estudio de Convenios Institucionales y Tarifas"
    subtitle="Formaliza contratos comerciales con control de techo presupuestal o escalas porcentuales de descuento."
    badge={{
      label: modals.studioType === 'TARIFARIO' ? nextTariffCode : nextContractCode,
      tone: 'emerald',
    }}
    onClose={() => modals.setStudioOpen(false)}
    subheader={
      <PkTypeCards
        label="Tipo de Acuerdo Comercial a Configurar"
        options={CONTRACT_STUDIO_OPTIONS}
        value={modals.studioType}
        onChange={(key) => modals.setStudioType(key as ContractStudioType)}
      />
    }
    footerLeft={
      <span style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>
        {modals.studioType === 'TARIFARIO'
          ? `Nueva escala tarifaria ${nextTariffCode} con aplicación inmediata`
          : `Techo presupuestal proyectado: ${formatCop(Number(modals.contractCeiling) || 0)}`}
      </span>
    }
    footerActions={
      <>
        <button
          type="button"
          className="pk-btn pk-btn-outline"
          onClick={() => modals.setStudioOpen(false)}
          disabled={busy}
        >
          Cancelar
        </button>
        <button
          type="submit"
          form="pk-fs-contract-form"
          className="pk-btn pk-btn-emerald"
          disabled={busy}
        >
          {busy
            ? 'Guardando...'
            : modals.studioType === 'TARIFARIO'
            ? '💾 Guardar Tarifa Comercial'
            : '💾 Guardar Convenio Marco'}
        </button>
      </>
    }
  >
    <form id="pk-fs-contract-form" onSubmit={onSubmit} className="pk-stack">
      {modals.studioType === 'TARIFARIO' ? (
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">🏷️ Parámetros de Escala Tarifaria</div>
          </div>
          <div className="pk-card-body">
            <div className="pk-form-grid cols-2">
              <PkAutoCodeInput label="Código Tarifa" value={nextTariffCode} />
              <div className="pk-field">
                <label htmlFor="pk-trf-discount">Descuento Comercial (%) *</label>
                <input
                  id="pk-trf-discount"
                  required
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={modals.tariffDiscount}
                  onChange={(e) => modals.setTariffDiscount(e.target.value)}
                />
              </div>
              <div className="pk-field pk-col-span-full">
                <label htmlFor="pk-trf-name">Nombre Oficial de la Tarifa *</label>
                <input
                  id="pk-trf-name"
                  required
                  value={modals.tariffName}
                  onChange={(e) => modals.setTariffName(e.target.value)}
                  placeholder="Ej: Aliado Corporativo Oro"
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="pk-card" style={{ overflow: 'visible' }}>
          <div className="pk-card-head">
            <div className="pk-card-title">
              {modals.studioType === 'INSTITUCIONAL'
                ? '🏛️ Condiciones del Contrato Institucional y Bolsa Presupuestal'
                : '🏢 Condiciones del Convenio Corporativo Empresarial'}
            </div>
          </div>
          <div className="pk-card-body">
            <div className="pk-form-grid cols-2">
              <PkAutoCodeInput label="Código Convenio" value={nextContractCode} />
              <div className="pk-field">
                <label htmlFor="pk-cnt-nit">NIT Entidad Contratante</label>
                <input
                  id="pk-cnt-nit"
                  value={modals.contractNit}
                  onChange={(e) => modals.setContractNit(e.target.value)}
                  placeholder="890.211.409-3"
                />
              </div>
              <div className="pk-field pk-col-span-full">
                <label htmlFor="pk-cnt-name">Nombre del Convenio / Objeto Contractual *</label>
                <input
                  id="pk-cnt-name"
                  required
                  value={modals.contractName}
                  onChange={(e) => modals.setContractName(e.target.value)}
                  placeholder="Ej: Acuerdo Suministro Industrial del Norte"
                />
              </div>
              <PkSelect
                label="Tarifa Asociada"
                items={tariffs}
                value={modals.contractTariffId}
                onChange={modals.setContractTariffId}
                getValue={(t) => t.id}
                getLabel={(t) => `${t.code} — ${t.name} (-${t.discountPct}%)`}
                emptyLabel="Sin tarifa especial"
                onCreateNew={() => modals.setShowTariffModal(true)}
                createLabel="+ Nueva Tarifa"
                searchable
              />
              <div className="pk-field">
                <label htmlFor="pk-cnt-ceiling">Tope Presupuestal Contratado ($) *</label>
                <input
                  id="pk-cnt-ceiling"
                  required
                  type="number"
                  min={0}
                  step="10000"
                  value={modals.contractCeiling}
                  onChange={(e) => modals.setContractCeiling(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </form>
  </PkFullscreenDialog>
);
