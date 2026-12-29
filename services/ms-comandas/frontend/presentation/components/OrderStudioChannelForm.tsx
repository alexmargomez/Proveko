import React from 'react';
import { PkSelect, PkSimpleSelect, formatCop } from '@platform/ui-sdk';
import {
  PAYMENT_METHOD_OPTIONS,
  PICKUP_WINDOW_OPTIONS,
  type DiningTable,
  type OrderChannel,
} from '../../domain/models';
import { resolveStage } from '../../domain/rules';

export interface WaiterSelectOption {
  value: string;
  label: string;
}

interface OrderStudioChannelFormProps {
  channel: OrderChannel;
  physicalTables: DiningTable[];
  waiterSelectItems: WaiterSelectOption[];
  tableId: string;
  onSelectTable: (tableId: string) => void;
  waiter: string;
  onWaiterChange: (val: string) => void;
  guests: string;
  onGuestsChange: (val: string) => void;
  paymentMethod: string;
  onPaymentMethodChange: (val: string) => void;
  customerName: string;
  onCustomerNameChange: (val: string) => void;
  customerPhone: string;
  onCustomerPhoneChange: (val: string) => void;
  deliveryAddress: string;
  onDeliveryAddressChange: (val: string) => void;
  cashChangeFor: string;
  onCashChangeForChange: (val: string) => void;
  pickupWindow: string;
  onPickupWindowChange: (val: string) => void;
  onCreateTable: () => void;
  onCreateWaiter: () => void;
}

export const OrderStudioChannelForm: React.FC<OrderStudioChannelFormProps> = ({
  channel,
  physicalTables,
  waiterSelectItems,
  tableId,
  onSelectTable,
  waiter,
  onWaiterChange,
  guests,
  onGuestsChange,
  paymentMethod,
  onPaymentMethodChange,
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
  deliveryAddress,
  onDeliveryAddressChange,
  cashChangeFor,
  onCashChangeForChange,
  pickupWindow,
  onPickupWindowChange,
  onCreateTable,
  onCreateWaiter,
}) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">
        {channel === 'MESA'
          ? 'Datos Operativos de Mesa y Mesero'
          : channel === 'DOMICILIO'
          ? 'Datos del Cliente y Dirección de Domicilio'
          : 'Datos de Retiro en Mostrador'}
      </div>
    </div>
    <div className="pk-card-body">
      {channel === 'MESA' && (
        <div className="pk-form-grid cols-4">
          <PkSelect
            label="Mesa o Ambiente Destino *"
            items={physicalTables}
            value={tableId}
            onChange={onSelectTable}
            getValue={(t) => t.id}
            getLabel={(t) =>
              `${t.name} — ${t.zone} (${resolveStage(t) === 'LIBRE' ? 'Libre' : formatCop(t.total)})`
            }
            onCreateNew={onCreateTable}
            createLabel="+ Nueva Mesa"
            searchable
          />

          <PkSelect
            label="Mesero Asignado *"
            items={waiterSelectItems}
            value={waiter}
            onChange={onWaiterChange}
            getValue={(w) => w.value}
            getLabel={(w) => w.label}
            onCreateNew={onCreateWaiter}
            createLabel="+ Nuevo Mesero"
            searchable
          />

          <div className="pk-field">
            <label>Personas en Mesa (Aforo)</label>
            <input
              type="number"
              min="1"
              max="40"
              value={guests}
              onChange={(e) => onGuestsChange(e.target.value)}
            />
          </div>

          <PkSimpleSelect
            label="Medio de Pago Estimado"
            value={paymentMethod}
            onChange={onPaymentMethodChange}
            options={PAYMENT_METHOD_OPTIONS}
          />

          <div className="pk-field pk-col-span-full">
            <label>Titular de la Cuenta / Reserva (Opcional)</label>
            <input
              value={customerName}
              onChange={(e) => onCustomerNameChange(e.target.value)}
              placeholder="Ej: Familia Gómez / Reserva Empresarial"
            />
          </div>
        </div>
      )}

      {channel === 'DOMICILIO' && (
        <div className="pk-form-grid cols-3">
          <div className="pk-field">
            <label>Nombre del Cliente *</label>
            <input
              required
              value={customerName}
              onChange={(e) => onCustomerNameChange(e.target.value)}
              placeholder="Ej: Valentina Gómez"
            />
          </div>

          <div className="pk-field">
            <label>Teléfono / Celular de Contacto *</label>
            <input
              value={customerPhone}
              onChange={(e) => onCustomerPhoneChange(e.target.value)}
              placeholder="Ej: 300 412 8890"
            />
          </div>

          <PkSimpleSelect
            label="Medio de Recaudo"
            value={paymentMethod}
            onChange={onPaymentMethodChange}
            options={PAYMENT_METHOD_OPTIONS}
          />

          <div className="pk-field" style={{ gridColumn: 'span 2' }}>
            <label>Dirección Exacta de Entrega (Barrio, Edificio, Apto/Oficina) *</label>
            <input
              required
              value={deliveryAddress}
              onChange={(e) => onDeliveryAddressChange(e.target.value)}
              placeholder="Ej: Cra 43A # 18-45 Apto 602, Portería Principal"
            />
          </div>

          <div className="pk-field">
            <label>Devuelta para Efectivo (COP Opcional)</label>
            <input
              type="number"
              min="0"
              step="1000"
              value={cashChangeFor}
              onChange={(e) => onCashChangeForChange(e.target.value)}
              placeholder="Ej: 100000"
            />
          </div>
        </div>
      )}

      {channel === 'PARA_LLEVAR' && (
        <div className="pk-form-grid cols-4">
          <div className="pk-field">
            <label>Nombre de Quien Retira *</label>
            <input
              required
              value={customerName}
              onChange={(e) => onCustomerNameChange(e.target.value)}
              placeholder="Ej: Sebastián Morales"
            />
          </div>

          <div className="pk-field">
            <label>Teléfono de Aviso</label>
            <input
              value={customerPhone}
              onChange={(e) => onCustomerPhoneChange(e.target.value)}
              placeholder="Ej: 315 780 2314"
            />
          </div>

          <PkSimpleSelect
            label="Modalidad y Ventana de Retiro"
            value={pickupWindow}
            onChange={onPickupWindowChange}
            options={PICKUP_WINDOW_OPTIONS}
          />

          <PkSimpleSelect
            label="Medio de Pago"
            value={paymentMethod}
            onChange={onPaymentMethodChange}
            options={PAYMENT_METHOD_OPTIONS}
          />
        </div>
      )}
    </div>
  </div>
);
