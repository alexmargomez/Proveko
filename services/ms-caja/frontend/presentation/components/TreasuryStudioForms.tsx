import React from 'react';
import { PkAutoCodeInput, PkSimpleSelect } from '@platform/ui-sdk';
import {
  BANK_ACCOUNT_OPTIONS,
  BANK_MOVEMENT_TYPE_OPTIONS,
  EXPENSE_CATEGORY_OPTIONS,
  INCOME_CATEGORY_OPTIONS,
  INCOME_METHOD_OPTIONS,
  PAYMENT_SOURCE_OPTIONS,
  type BankMovementFormDraft,
  type ExpenseFormDraft,
  type IncomeFormDraft,
} from '../../domain/models';

export const IncomeFormSection: React.FC<{
  readonly nextCode: string;
  readonly draft: IncomeFormDraft;
  readonly onChange: (next: IncomeFormDraft) => void;
}> = ({ nextCode, draft, onChange }) => (
  <div className="pk-card" style={{ overflow: 'visible' }}>
    <div className="pk-card-head">
      <div className="pk-card-title">💵 Recibo Oficial de Apertura o Ingreso en Gaveta</div>
    </div>
    <div className="pk-card-body">
      <div className="pk-form-grid cols-2">
        <PkAutoCodeInput label="Recibo de Caja" value={nextCode} />
        <PkSimpleSelect
          label="Categoría del Ingreso"
          options={INCOME_CATEGORY_OPTIONS}
          value={draft.category}
          onChange={(category) => onChange({ ...draft, category })}
          searchable={false}
        />
        <div className="pk-field pk-col-span-full">
          <label>Descripción / Detalle del Ingreso *</label>
          <input
            required
            value={draft.description}
            onChange={(e) => onChange({ ...draft, description: e.target.value })}
            placeholder="Ej: Base inicial de efectivo para apertura turno mañana"
          />
        </div>
        <div className="pk-field">
          <label>Valor del Ingreso ($) *</label>
          <input
            required
            type="number"
            min="1"
            step="any"
            value={draft.amount}
            onChange={(e) => onChange({ ...draft, amount: e.target.value })}
            placeholder="Ej: 300000"
          />
        </div>
        <PkSimpleSelect
          label="Medio de Recaudo"
          options={INCOME_METHOD_OPTIONS}
          value={draft.paymentMethod}
          onChange={(paymentMethod) => onChange({ ...draft, paymentMethod })}
          searchable={false}
        />
        <div className="pk-field pk-col-span-full">
          <label>Cajero / Responsable de Custodia</label>
          <input
            value={draft.responsible}
            onChange={(e) => onChange({ ...draft, responsible: e.target.value })}
            placeholder="Caja Principal"
          />
        </div>
      </div>
    </div>
  </div>
);

export const ExpenseFormSection: React.FC<{
  readonly nextCode: string;
  readonly draft: ExpenseFormDraft;
  readonly onChange: (next: ExpenseFormDraft) => void;
}> = ({ nextCode, draft, onChange }) => (
  <div className="pk-card" style={{ overflow: 'visible' }}>
    <div className="pk-card-head">
      <div className="pk-card-title">📤 Comprobante de Salida Operativa o Gasto con Soporte</div>
    </div>
    <div className="pk-card-body">
      <div className="pk-form-grid cols-2">
        <PkAutoCodeInput label="Comprobante Egreso" value={nextCode} />
        <PkSimpleSelect
          label="Categoría del Gasto"
          options={EXPENSE_CATEGORY_OPTIONS}
          value={draft.category}
          onChange={(category) => onChange({ ...draft, category })}
          searchable
        />
        <div className="pk-field pk-col-span-full">
          <label>Descripción / Concepto Soportado *</label>
          <input
            required
            value={draft.description}
            onChange={(e) => onChange({ ...draft, description: e.target.value })}
            placeholder="Ej: Compra rollos térmicos 80mm y suministros de atención"
          />
        </div>
        <div className="pk-field">
          <label>Valor del Egreso ($) *</label>
          <input
            required
            type="number"
            min="1"
            step="any"
            value={draft.amount}
            onChange={(e) => onChange({ ...draft, amount: e.target.value })}
            placeholder="Ej: 45000"
          />
        </div>
        <PkSimpleSelect
          label="Origen de Fondos"
          options={PAYMENT_SOURCE_OPTIONS}
          value={draft.paymentSource}
          onChange={(paymentSource) => onChange({ ...draft, paymentSource })}
          searchable={false}
        />
        <div className="pk-field pk-col-span-full">
          <label>Autorizado por / Beneficiario</label>
          <input
            value={draft.responsible}
            onChange={(e) => onChange({ ...draft, responsible: e.target.value })}
            placeholder="Caja Principal"
          />
        </div>
      </div>
    </div>
  </div>
);

export const BankMovementFormSection: React.FC<{
  readonly nextCode: string;
  readonly draft: BankMovementFormDraft;
  readonly onChange: (next: BankMovementFormDraft) => void;
}> = ({ nextCode, draft, onChange }) => (
  <div className="pk-card" style={{ overflow: 'visible' }}>
    <div className="pk-card-head">
      <div className="pk-card-title">🏦 Registro y Conciliación en Cuenta Bancaria o Billetera</div>
    </div>
    <div className="pk-card-body">
      <div className="pk-form-grid cols-2">
        <PkAutoCodeInput label="Consecutivo Banco" value={nextCode} />
        <PkSimpleSelect
          label="Cuenta Empresarial o Billetera Digital"
          options={BANK_ACCOUNT_OPTIONS}
          value={draft.accountName}
          onChange={(accountName) => onChange({ ...draft, accountName })}
          searchable
        />
        <PkSimpleSelect
          label="Sentido del Movimiento"
          options={BANK_MOVEMENT_TYPE_OPTIONS}
          value={draft.movementType}
          onChange={(movementType) => onChange({ ...draft, movementType })}
          searchable={false}
        />
        <div className="pk-field">
          <label>N° Aprobación / Referencia ACH</label>
          <input
            value={draft.reference}
            onChange={(e) => onChange({ ...draft, reference: e.target.value })}
            placeholder="Ej: CUS-992841"
          />
        </div>
        <div className="pk-field">
          <label>Concepto Conciliado *</label>
          <input
            required
            value={draft.concept}
            onChange={(e) => onChange({ ...draft, concept: e.target.value })}
            placeholder="Ej: Pago QR corporativo / Giro factura proveedor"
          />
        </div>
        <div className="pk-field">
          <label>Valor Conciliado ($) *</label>
          <input
            required
            type="number"
            min="1"
            step="any"
            value={draft.amount}
            onChange={(e) => onChange({ ...draft, amount: e.target.value })}
            placeholder="Ej: 180000"
          />
        </div>
      </div>
    </div>
  </div>
);
