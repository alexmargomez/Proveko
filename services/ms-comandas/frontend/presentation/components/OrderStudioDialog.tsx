import React from 'react';
import { PkFullscreenDialog, PkTypeCards, formatCop } from '@platform/ui-sdk';
import {
  CHANNEL_TYPE_CARDS,
  type DiningTable,
  type DraftOrderLine,
  type MenuItem,
  type OrderChannel,
} from '../../domain/models';
import {
  OrderStudioChannelForm,
  type WaiterSelectOption,
} from './OrderStudioChannelForm';
import { OrderStudioMenuCatalog } from './OrderStudioMenuCatalog';
import { OrderStudioTicketPreview } from './OrderStudioTicketPreview';

interface OrderStudioDialogProps {
  open: boolean;
  onClose: () => void;
  busy: boolean;
  notesEnabled: boolean;
  channel: OrderChannel;
  onChannelChange: (channel: OrderChannel) => void;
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
  menuCategories: string[];
  menuCategory: string;
  onMenuCategoryChange: (cat: string) => void;
  menuSearch: string;
  onMenuSearchChange: (q: string) => void;
  quickNote: string;
  onQuickNoteChange: (note: string) => void;
  filteredStudioMenu: MenuItem[];
  selectedStudioTable: DiningTable | null;
  draftLines: DraftOrderLine[];
  draftSubtotal: number;
  existingTableTotal: number;
  studioProjectedTotal: number;
  onAddDish: (dish: MenuItem) => void;
  onUpdateQty: (draftId: string, delta: number) => void;
  onUpdateNote: (draftId: string, note: string) => void;
  onRemoveLine: (draftId: string) => void;
  onCreateTable: () => void;
  onCreateWaiter: () => void;
  onCreateDish: () => void;
  onSubmit: () => void;
}

export const OrderStudioDialog: React.FC<OrderStudioDialogProps> = ({
  open,
  onClose,
  busy,
  notesEnabled,
  channel,
  onChannelChange,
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
  menuCategories,
  menuCategory,
  onMenuCategoryChange,
  menuSearch,
  onMenuSearchChange,
  quickNote,
  onQuickNoteChange,
  filteredStudioMenu,
  selectedStudioTable,
  draftLines,
  draftSubtotal,
  existingTableTotal,
  studioProjectedTotal,
  onAddDish,
  onUpdateQty,
  onUpdateNote,
  onRemoveLine,
  onCreateTable,
  onCreateWaiter,
  onCreateDish,
  onSubmit,
}) => (
  <PkFullscreenDialog
    open={open}
    title="Estudio Gastronómico de Toma de Comanda"
    subtitle="Selecciona la modalidad operativa, asigna mesa y mesero, personaliza notas de cocina y confirma el pedido."
    badge={{
      label:
        channel === 'DOMICILIO'
          ? 'Canal Domicilio'
          : channel === 'PARA_LLEVAR'
          ? 'Canal Para Llevar'
          : 'Servicio en Salón',
      tone: channel === 'DOMICILIO' ? 'rose' : channel === 'PARA_LLEVAR' ? 'amber' : 'blue',
    }}
    onClose={onClose}
    subheader={
      <PkTypeCards
        label="1. Modalidad de Atención de la Comanda"
        options={CHANNEL_TYPE_CARDS}
        value={channel}
        onChange={(next) => onChannelChange(next as OrderChannel)}
      />
    }
    footerLeft={
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: 11.5, color: 'var(--pk-muted)', fontWeight: 700 }}>
            NUEVOS ÍTEMS EN COMANDA
          </div>
          <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--pk-navy)' }}>
            {draftLines.reduce((acc, l) => acc + l.qty, 0)} unidad(es) · {formatCop(draftSubtotal)}
          </div>
        </div>
        {existingTableTotal > 0 && (
          <div style={{ borderLeft: '1px solid #cbd5e1', paddingLeft: 16 }}>
            <div style={{ fontSize: 11.5, color: 'var(--pk-muted)', fontWeight: 700 }}>
              CUENTA ACUMULADA PROYECTADA
            </div>
            <div style={{ fontSize: 18, fontWeight: 900, color: 'var(--pk-emerald)' }}>
              {formatCop(studioProjectedTotal)}
            </div>
          </div>
        )}
      </div>
    }
    footerActions={
      <>
        <button
          type="button"
          className="pk-btn pk-btn-outline"
          disabled={busy}
          onClick={onClose}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="pk-btn pk-btn-primary"
          disabled={busy || draftLines.length === 0}
          onClick={onSubmit}
        >
          {busy ? 'Enviando comanda...' : 'Confirmar y Enviar Comanda'}
        </button>
      </>
    }
  >
    <OrderStudioChannelForm
      channel={channel}
      physicalTables={physicalTables}
      waiterSelectItems={waiterSelectItems}
      tableId={tableId}
      onSelectTable={onSelectTable}
      waiter={waiter}
      onWaiterChange={onWaiterChange}
      guests={guests}
      onGuestsChange={onGuestsChange}
      paymentMethod={paymentMethod}
      onPaymentMethodChange={onPaymentMethodChange}
      customerName={customerName}
      onCustomerNameChange={onCustomerNameChange}
      customerPhone={customerPhone}
      onCustomerPhoneChange={onCustomerPhoneChange}
      deliveryAddress={deliveryAddress}
      onDeliveryAddressChange={onDeliveryAddressChange}
      cashChangeFor={cashChangeFor}
      onCashChangeForChange={onCashChangeForChange}
      pickupWindow={pickupWindow}
      onPickupWindowChange={onPickupWindowChange}
      onCreateTable={onCreateTable}
      onCreateWaiter={onCreateWaiter}
    />

    <div className="pk-comandas-split">
      <OrderStudioMenuCatalog
        menuCategories={menuCategories}
        selectedCategory={menuCategory}
        onCategoryChange={onMenuCategoryChange}
        searchQuery={menuSearch}
        onSearchChange={onMenuSearchChange}
        quickNote={quickNote}
        onQuickNoteChange={onQuickNoteChange}
        items={filteredStudioMenu}
        onAddDish={onAddDish}
        onCreateDish={onCreateDish}
      />

      <OrderStudioTicketPreview
        channel={channel}
        selectedTable={selectedStudioTable}
        customerName={customerName}
        deliveryAddress={deliveryAddress}
        pickupWindow={pickupWindow}
        guests={guests}
        waiter={waiter}
        paymentMethod={paymentMethod}
        draftLines={draftLines}
        draftSubtotal={draftSubtotal}
        notesEnabled={notesEnabled}
        busy={busy}
        onUpdateQty={onUpdateQty}
        onUpdateNote={onUpdateNote}
        onRemoveLine={onRemoveLine}
        onSubmit={onSubmit}
      />
    </div>
  </PkFullscreenDialog>
);
