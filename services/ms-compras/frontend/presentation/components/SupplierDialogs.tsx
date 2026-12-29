import React from 'react';
import {
  PkAutoCodeInput,
  PkConfirmModal,
  PkFullscreenDialog,
  PkModal,
  PkTypeCards,
} from '@platform/ui-sdk';
import {
  SUPPLIER_STUDIO_OPTIONS,
  type Supplier,
  type SupplierStudioType,
} from '../../domain/models';
import { getSupplierCategoryLabel } from '../../domain/rules';

export interface SupplierDialogsProps {
  readonly busy: boolean;
  readonly nextSupplierCode: string;
  readonly studioOpen: boolean;
  readonly onCloseStudio: () => void;
  readonly studioType: SupplierStudioType;
  readonly onStudioTypeChange: (type: SupplierStudioType) => void;
  readonly quickModalOpen: boolean;
  readonly onCloseQuickModal: () => void;
  readonly nit: string;
  readonly onNitChange: (val: string) => void;
  readonly name: string;
  readonly onNameChange: (val: string) => void;
  readonly city: string;
  readonly onCityChange: (val: string) => void;
  readonly phone: string;
  readonly onPhoneChange: (val: string) => void;
  readonly email: string;
  readonly onEmailChange: (val: string) => void;
  readonly onSubmitSupplier: (fromQuickModal: boolean) => Promise<void>;
  readonly deleteTarget: Supplier | null;
  readonly onConfirmDelete: () => void;
  readonly onCancelDelete: () => void;
}

interface SupplierFormFieldsProps {
  readonly nextSupplierCode: string;
  readonly nit: string;
  readonly onNitChange: (val: string) => void;
  readonly name: string;
  readonly onNameChange: (val: string) => void;
  readonly city: string;
  readonly onCityChange: (val: string) => void;
  readonly phone: string;
  readonly onPhoneChange: (val: string) => void;
  readonly email: string;
  readonly onEmailChange: (val: string) => void;
  readonly compact?: boolean;
}

const SupplierFormFields: React.FC<SupplierFormFieldsProps> = ({
  nextSupplierCode,
  nit,
  onNitChange,
  name,
  onNameChange,
  city,
  onCityChange,
  phone,
  onPhoneChange,
  email,
  onEmailChange,
  compact = false,
}) => (
  <>
    <PkAutoCodeInput label="Código Proveedor" value={nextSupplierCode} />
    <div className="pk-field">
      <label>{compact ? 'NIT / Identificación *' : 'NIT / Identificación Tributaria *'}</label>
      <input
        required
        value={nit}
        onChange={(e) => onNitChange(e.target.value)}
        placeholder={compact ? 'Ej: 901.334.550-8' : 'Ej: 860.025.147-1'}
      />
    </div>
    <div className="pk-field pk-col-span-full">
      <label>{compact ? 'Razón Social *' : 'Razón Social / Nombre Comercial *'}</label>
      <input
        required
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
        placeholder={compact ? 'Ej: Comercializadora Central S.A.S.' : 'Ej: Suministros Industriales S.A.S.'}
      />
    </div>
    <div className="pk-field">
      <label>{compact ? 'Ciudad' : 'Ciudad Sede'}</label>
      <input
        value={city}
        onChange={(e) => onCityChange(e.target.value)}
        placeholder={compact ? undefined : 'Bogotá D.C.'}
      />
    </div>
    <div className="pk-field">
      <label>{compact ? 'Teléfono' : 'Teléfono Comercial'}</label>
      <input
        value={phone}
        onChange={(e) => onPhoneChange(e.target.value)}
        placeholder={compact ? undefined : 'Ej: 3102223344'}
      />
    </div>
    <div className="pk-field pk-col-span-full">
      <label>{compact ? 'Correo Electrónico' : 'Correo Electrónico de Pedidos'}</label>
      <input
        type="email"
        value={email}
        onChange={(e) => onEmailChange(e.target.value)}
        placeholder="ventas@proveedor.co"
      />
    </div>
  </>
);

export const SupplierDialogs: React.FC<SupplierDialogsProps> = ({
  busy,
  nextSupplierCode,
  studioOpen,
  onCloseStudio,
  studioType,
  onStudioTypeChange,
  quickModalOpen,
  onCloseQuickModal,
  nit,
  onNitChange,
  name,
  onNameChange,
  city,
  onCityChange,
  phone,
  onPhoneChange,
  email,
  onEmailChange,
  onSubmitSupplier,
  deleteTarget,
  onConfirmDelete,
  onCancelDelete,
}) => (
  <>
    <PkFullscreenDialog
      open={studioOpen}
      title="Estudio de Homologación de Proveedor"
      subtitle="Registra aliados comerciales nacionales o importadores habilitados para órdenes de abastecimiento."
      badge={{ label: nextSupplierCode, tone: 'blue' }}
      onClose={onCloseStudio}
      subheader={
        <PkTypeCards
          label="Categoría de Proveedor a Homologar"
          options={SUPPLIER_STUDIO_OPTIONS}
          value={studioType}
          onChange={(key) => onStudioTypeChange(key as SupplierStudioType)}
        />
      }
      footerLeft={
        <span style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>
          Ficha oficial {nextSupplierCode} · Categoría: {getSupplierCategoryLabel(studioType)}
        </span>
      }
      footerActions={
        <>
          <button type="button" className="pk-btn pk-btn-outline" onClick={onCloseStudio} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" form="pk-fs-supplier-form" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Guardando...' : '💾 Homologar Proveedor'}
          </button>
        </>
      }
    >
      <form
        id="pk-fs-supplier-form"
        onSubmit={(e) => {
          e.preventDefault();
          void onSubmitSupplier(false);
        }}
        className="pk-stack"
      >
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">🏢 Datos Tributarios y Contacto de Abastecimiento</div>
          </div>
          <div className="pk-card-body">
            <div className="pk-form-grid cols-2">
              <SupplierFormFields
                nextSupplierCode={nextSupplierCode}
                nit={nit}
                onNitChange={onNitChange}
                name={name}
                onNameChange={onNameChange}
                city={city}
                onCityChange={onCityChange}
                phone={phone}
                onPhoneChange={onPhoneChange}
                email={email}
                onEmailChange={onEmailChange}
              />
            </div>
          </div>
        </div>
      </form>
    </PkFullscreenDialog>

    <PkModal open={quickModalOpen} title="🏢 Nuevo Proveedor Homologado" onClose={onCloseQuickModal}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void onSubmitSupplier(true);
        }}
        className="pk-form-grid cols-2"
      >
        <SupplierFormFields
          compact
          nextSupplierCode={nextSupplierCode}
          nit={nit}
          onNitChange={onNitChange}
          name={name}
          onNameChange={onNameChange}
          city={city}
          onCityChange={onCityChange}
          phone={phone}
          onPhoneChange={onPhoneChange}
          email={email}
          onEmailChange={onEmailChange}
        />
        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onCloseQuickModal} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Guardando...' : '💾 Guardar Proveedor'}
          </button>
        </div>
      </form>
    </PkModal>

    <PkConfirmModal
      open={Boolean(deleteTarget)}
      title="Eliminar Proveedor"
      message={
        deleteTarget
          ? `¿Confirmas eliminar al proveedor ${deleteTarget.name} (${deleteTarget.code}) del directorio?`
          : ''
      }
      confirmLabel="Eliminar Proveedor"
      onConfirm={onConfirmDelete}
      onCancel={onCancelDelete}
      busy={busy}
    />
  </>
);
