import React from 'react';
import {
  FeatureGate,
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkProgressBar,
  PkSelect,
  PkSimpleSelect,
  PkTypeCards,
  formatCop,
} from '@platform/ui-sdk';
import {
  CUSTOMER_TYPE_OPTIONS,
  TAX_REGIME_OPTIONS,
  type Contract,
  type Tariff,
} from '../../domain/models';
import type { CustomerStudioFormState } from '../hooks/useCustomerStudioForm';

export interface CustomerStudioDialogProps {
  readonly form: CustomerStudioFormState;
  readonly nextCustomerCode: string;
  readonly tariffs: Tariff[];
  readonly contracts: Contract[];
  readonly canCreateContractOrTariff: boolean;
  readonly busy: boolean;
  readonly onSubmit: (e: React.FormEvent) => void;
  readonly onOpenNewTariffModal: () => void;
  readonly onOpenNewContractModal: () => void;
}

export const CustomerStudioDialog: React.FC<CustomerStudioDialogProps> = ({
  form,
  nextCustomerCode,
  tariffs,
  contracts,
  canCreateContractOrTariff,
  busy,
  onSubmit,
  onOpenNewTariffModal,
  onOpenNewContractModal,
}) => (
  <PkFullscreenDialog
    open={form.open}
    title="Estudio Comercial de Alta de Cliente 360°"
    subtitle="Selecciona la naturaleza jurídica y comercial del tercero para habilitar sus secciones tributarias y crediticias."
    badge={{ label: nextCustomerCode, tone: 'blue' }}
    onClose={() => form.setOpen(false)}
    subheader={
      <PkTypeCards
        label="Perfil Tributario y Comercial del Tercero"
        options={CUSTOMER_TYPE_OPTIONS}
        value={form.profileType}
        onChange={form.handleProfileTypeChange}
      />
    }
    footerLeft={
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <span className="pk-badge pk-badge-blue">{nextCustomerCode}</span>
        <span style={{ fontSize: 13, color: '#475569', fontWeight: 700 }}>
          Modalidad:{' '}
          {form.profileType === 'JURIDICA'
            ? 'Persona Jurídica NIT'
            : form.profileType === 'NATURAL'
            ? 'Persona Natural'
            : 'Cuenta Corporativa con Cupo y Convenio'}
        </span>
      </div>
    }
    footerActions={
      <>
        <button
          type="button"
          className="pk-btn pk-btn-outline"
          onClick={() => form.setOpen(false)}
          disabled={busy}
        >
          Cancelar
        </button>
        <button
          type="submit"
          form="pk-fs-customer-form"
          className="pk-btn pk-btn-primary"
          disabled={busy}
        >
          {busy ? 'Guardando...' : '💾 Guardar Cliente en Directorio'}
        </button>
      </>
    }
  >
    <form id="pk-fs-customer-form" onSubmit={onSubmit} className="pk-stack">
      <div className="pk-card" style={{ overflow: 'visible' }}>
        <div className="pk-card-head">
          <div className="pk-card-title">
            {form.profileType === 'NATURAL'
              ? '👤 Identificación y Contacto del Cliente'
              : '🏢 Identificación Societaria y Sede Comercial'}
          </div>
        </div>
        <div className="pk-card-body">
          <div className="pk-form-grid">
            <PkAutoCodeInput label="Código Maestro" value={nextCustomerCode} />

            <div className="pk-field">
              <label htmlFor="pk-cust-nit">
                {form.profileType === 'NATURAL'
                  ? 'Documento de Identidad (CC / CE) *'
                  : 'NIT con Dígito de Verificación *'}
              </label>
              <input
                id="pk-cust-nit"
                required
                value={form.nit}
                onChange={(e) => form.setNit(e.target.value)}
                placeholder={form.profileType === 'NATURAL' ? '1.020.745.881' : '900.512.340-8'}
              />
            </div>

            <div className="pk-field">
              <label htmlFor="pk-cust-city">Ciudad / Municipio</label>
              <input
                id="pk-cust-city"
                value={form.city}
                onChange={(e) => form.setCity(e.target.value)}
                placeholder="Bogotá D.C."
              />
            </div>

            <div className="pk-field pk-col-span-2">
              <label htmlFor="pk-cust-name">
                {form.profileType === 'NATURAL' ? 'Nombre Completo del Titular *' : 'Razón Social Legal *'}
              </label>
              <input
                id="pk-cust-name"
                required
                value={form.name}
                onChange={(e) => form.setName(e.target.value)}
                placeholder={
                  form.profileType === 'NATURAL'
                    ? 'Ej: Carolina Méndez Vargas'
                    : 'Ej: Comercializadora del Oriente S.A.S.'
                }
              />
            </div>

            <div className="pk-field">
              <label htmlFor="pk-cust-phone">Teléfono de Contacto</label>
              <input
                id="pk-cust-phone"
                value={form.phone}
                onChange={(e) => form.setPhone(e.target.value)}
                placeholder="6017402200"
              />
            </div>

            <div className="pk-field">
              <label htmlFor="pk-cust-email">Correo Recepción Factura Electrónica</label>
              <input
                id="pk-cust-email"
                type="email"
                value={form.email}
                onChange={(e) => form.setEmail(e.target.value)}
                placeholder="facturacion@empresa.co"
              />
            </div>

            <div className="pk-field pk-col-span-2">
              <label htmlFor="pk-cust-address">Dirección Física / Sede Principal</label>
              <input
                id="pk-cust-address"
                value={form.address}
                onChange={(e) => form.setAddress(e.target.value)}
                placeholder="Calle 72 # 10-34 Of. 502"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="pk-card" style={{ overflow: 'visible' }}>
        <div className="pk-card-head">
          <div className="pk-card-title">
            {form.profileType === 'NATURAL'
              ? '🏷️ Condición Tarifaria de Mostrador'
              : '💳 Perfil Tributario, Convenio Marco y Línea de Crédito CxC'}
          </div>
        </div>
        <div className="pk-card-body">
          <div className="pk-form-grid cols-2">
            {form.profileType !== 'NATURAL' && (
              <PkSimpleSelect
                label="Responsabilidad Tributaria"
                options={TAX_REGIME_OPTIONS}
                value={form.taxRegime}
                onChange={form.setTaxRegime}
                searchable={false}
              />
            )}

            <PkSelect
              label="Tarifa Comercial Asignada"
              items={tariffs}
              value={form.tariffId}
              onChange={form.setTariffId}
              getValue={(t) => t.id}
              getLabel={(t) => `${t.code} — ${t.name} (-${t.discountPct}%)`}
              emptyLabel="Tarifa estándar (0%)"
              onCreateNew={canCreateContractOrTariff ? onOpenNewTariffModal : undefined}
              createLabel="+ Nueva Tarifa"
              searchable
            />

            {form.profileType !== 'NATURAL' && (
              <PkSelect
                label={
                  form.profileType === 'CORPORATIVA_CUPO'
                    ? 'Convenio Corporativo Vinculado *'
                    : 'Convenio Comercial (Opcional)'
                }
                items={contracts}
                value={form.contractId}
                onChange={form.handleSelectContract}
                getValue={(c) => c.id}
                getLabel={(c) => `${c.code} — ${c.name} (Disp: ${formatCop(c.availableBalance)})`}
                emptyLabel="Particular (Sin convenio)"
                onCreateNew={canCreateContractOrTariff ? onOpenNewContractModal : undefined}
                createLabel="+ Nuevo Convenio"
                searchable
              />
            )}

            {form.profileType !== 'NATURAL' && (
              <FeatureGate module="cartera_cxc" feature="cupo_credito_control">
                <div className="pk-field">
                  <label htmlFor="pk-cust-limit">Cupo de Crédito Autorizado ($)</label>
                  <input
                    id="pk-cust-limit"
                    type="number"
                    min={0}
                    step="10000"
                    value={form.creditLimit}
                    onChange={(e) => form.setCreditLimit(e.target.value)}
                  />
                </div>
              </FeatureGate>
            )}

            {form.profileType !== 'NATURAL' && Number(form.creditLimit) > 0 && (
              <div className="pk-col-span-full">
                <PkProgressBar
                  label="Línea Rotativa Inicial Habilitada"
                  valueLabel={`${formatCop(Number(form.creditLimit) || 0)} disponible (100%)`}
                  pct={100}
                  tone="emerald"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </form>
  </PkFullscreenDialog>
);
