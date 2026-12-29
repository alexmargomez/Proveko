import React from 'react';
import {
  PkFullscreenDialog,
  PkProcessNodes,
  PkTypeCards,
  formatCop,
} from '@platform/ui-sdk';
import type {
  ComandaMenuOption,
  ComandaOrderOption,
  ContractOption,
  CustomerOption,
  InvoiceStudioInitialDraft,
  InvoiceStudioSubmitPayload,
  InvoiceTypeKey,
  ProductOption,
  TariffOption,
  VehicleOption,
  WorkerOption,
} from '../../domain/models';
import { buildFourStageNodes } from '../../domain/rules';
import { useInvoiceStudioState } from '../hooks/useInvoiceStudioState';
import { InvoiceComandaPickerModal } from './InvoiceComandaPickerModal';
import { InvoiceItemPickerModal } from './InvoiceItemPickerModal';
import { InvoiceStudioHeaderSection } from './InvoiceStudioHeaderSection';
import { InvoiceStudioLinesSection } from './InvoiceStudioLinesSection';
import { InvoiceStudioPaymentSection } from './InvoiceStudioPaymentSection';

export interface InvoiceFullscreenStudioProps {
  open: boolean;
  onClose: () => void;
  busy: boolean;
  nextInvoiceNumber: string;
  initialState: InvoiceStudioInitialDraft | null;
  customers: CustomerOption[];
  contracts: ContractOption[];
  tariffs: TariffOption[];
  products: ProductOption[];
  vehicles: VehicleOption[];
  workers: WorkerOption[];
  comandaOrders?: ComandaOrderOption[];
  comandaMenu?: ComandaMenuOption[];
  onOpenNewCustomerModal: () => void;
  onOpenNewVehicleModal: () => void;
  onSubmit: (payload: InvoiceStudioSubmitPayload) => void;
}

export const InvoiceFullscreenStudio: React.FC<InvoiceFullscreenStudioProps> = ({
  open,
  onClose,
  busy,
  nextInvoiceNumber,
  initialState,
  customers,
  contracts,
  tariffs,
  products,
  vehicles,
  workers,
  comandaOrders = [],
  comandaMenu = [],
  onOpenNewCustomerModal,
  onOpenNewVehicleModal,
  onSubmit,
}) => {
  const studio = useInvoiceStudioState({
    open, initialState, customers, contracts, tariffs,
    products, vehicles, workers, comandaOrders, comandaMenu, onSubmit,
  });

  const { editingInv, editingDianStage, isConfirmedEdit, form, totals } = studio;
  const documentNumber = editingInv ? editingInv.id : nextInvoiceNumber;
  const processSteps = editingInv
    ? buildFourStageNodes(editingInv.docStatus, editingInv.dianStage, editingInv.cufe)
    : buildFourStageNodes('BORRADOR', 'SIN_ENVIAR', '');

  const badgeTone =
    editingDianStage === 'RECHAZADA'
      ? 'rose'
      : editingInv?.docStatus === 'BORRADOR'
      ? 'amber'
      : 'blue';

  const badgeLabel = editingInv
    ? editingDianStage === 'RECHAZADA'
      ? 'Subsanación DIAN'
      : editingInv.docStatus === 'BORRADOR'
      ? `Borrador ${editingInv.id}`
      : `Confirmada ${editingInv.id}`
    : `Próxima Oficial: ${nextInvoiceNumber}`;

  return (
    <>
      <PkFullscreenDialog
        open={open}
        onClose={onClose}
        title={editingInv ? `✏️ Editar Factura ${editingInv.id}` : '🧾 Crear Factura de Venta'}
        subtitle={
          editingInv
            ? 'Actualiza datos del adquiriente, conceptos o condiciones de pago antes de enviar o subsanar ante la DIAN.'
            : 'Completa los datos principales de la factura, agrega productos o servicios desde el selector y guarda en borrador o confirma en firme.'
        }
        badge={{ label: badgeLabel, tone: badgeTone }}
        subheader={
          <div className="pk-stack" style={{ gap: 14 }}>
            <div
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                gap: 16, flexWrap: 'wrap', padding: '8px 14px',
                background: '#ffffff', borderRadius: 12, border: '1px solid var(--pk-border)',
              }}
            >
              <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--pk-navy)' }}>
                Estado del Documento
              </div>
              <div style={{ flex: 1, minWidth: 'min(100%, 260px)', maxWidth: 680 }}>
                <PkProcessNodes steps={processSteps} compact />
              </div>
            </div>
            {studio.typeOptions.length > 1 && (
              <PkTypeCards
                label="Tipo de Factura"
                options={studio.typeOptions}
                value={form.invoiceType}
                onChange={(key) => studio.setInvoiceType(key as InvoiceTypeKey)}
              />
            )}
          </div>
        }
        footerLeft={
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: 11.5, color: 'var(--pk-muted)', fontWeight: 700 }}>
                RESUMEN DEL DOCUMENTO ({form.cart.length} ÍTEMS)
              </div>
              <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--pk-navy)' }}>
                Total: {formatCop(totals.grandTotal)}
                {totals.pendingBalance > 0 && (
                  <span style={{ marginLeft: 10, fontSize: 13, color: 'var(--pk-amber)', fontWeight: 800 }}>
                    • Saldo CxC: {formatCop(totals.pendingBalance)}
                  </span>
                )}
              </div>
            </div>
          </div>
        }
        footerActions={
          <>
            <button type="button" className="pk-btn pk-btn-outline" disabled={busy} onClick={onClose}>
              Cancelar
            </button>
            {!isConfirmedEdit && (
              <button
                type="button"
                className="pk-btn pk-btn-amber"
                disabled={busy}
                onClick={() => studio.triggerSubmit('DRAFT', false)}
              >
                {busy ? 'Guardando...' : '💾 Guardar Borrador'}
              </button>
            )}
            <button
              type="button"
              className="pk-btn pk-btn-primary"
              disabled={busy}
              onClick={() => studio.triggerSubmit('CONFIRM', false)}
            >
              {busy ? 'Procesando...' : isConfirmedEdit ? '💾 Guardar Corrección' : '✅ Confirmar Factura'}
            </button>
            <button
              type="button"
              className="pk-btn pk-btn-emerald"
              disabled={busy}
              onClick={() => studio.triggerSubmit('CONFIRM', true)}
            >
              {busy ? 'Procesando...' : isConfirmedEdit ? '🖨️ Guardar e Imprimir' : '🖨️ Confirmar e Imprimir'}
            </button>
          </>
        }
      >
        <div className="pk-stack" style={{ maxWidth: 1320, margin: '0 auto', width: '100%' }}>
          {editingDianStage === 'RECHAZADA' && editingInv && (
            <div className="pk-card" style={{ background: '#fff1f2', borderColor: '#fda4af', padding: '14px 18px' }}>
              <strong style={{ color: '#be123c', fontSize: 13.5 }}>
                ⚠️ Subsanación de Rechazo DIAN ({editingInv.rejectionCode || 'DIAN-RUT-04'}):{' '}
              </strong>
              <span style={{ fontSize: 13, color: '#9f1239' }}>
                {editingInv.rejectionMessage || 'Revisa el NIT, razón social o valores del documento.'}{' '}
                Al guardar los cambios podrás volver a transmitir en el Paso 1 DIAN.
              </span>
            </div>
          )}

          {form.linkedRoomId && (
            <div
              className="pk-card"
              style={{ background: '#ecfdf5', borderColor: '#a7f3d0', padding: '12px 18px', fontSize: 13, color: '#065f46' }}
            >
              <strong>🔗 Liquidación integrada:</strong> Habitación {form.linkedRoomId}{' '}
              registrará Check-Out al confirmar la factura.
            </div>
          )}

          <InvoiceStudioHeaderSection
            documentNumber={documentNumber}
            form={form}
            patchForm={studio.patchForm}
            hasClientes={studio.hasClientes}
            hasTallerModule={studio.hasTallerModule}
            customers={customers}
            contracts={contracts}
            vehicles={vehicles}
            workers={workers}
            selectedCustomer={studio.selectedCustomer}
            openComandaOrdersCount={studio.openComandaOrders.length}
            selectedComandaOrder={studio.selectedComandaOrder}
            grandTotal={totals.grandTotal}
            pendingBalancePreview={totals.pendingBalance}
            onSelectCustomer={studio.handleSelectCustomer}
            onSelectVehicle={studio.handleSelectVehicle}
            onOpenNewCustomerModal={onOpenNewCustomerModal}
            onOpenNewVehicleModal={onOpenNewVehicleModal}
            onOpenComandaDialog={() => studio.setComandaDialogOpen(true)}
          />

          <InvoiceStudioLinesSection
            cart={form.cart}
            hasInventario={studio.hasInventario}
            onOpenItemDialog={studio.openItemDialog}
            onUpdateCartItem={studio.updateCartItem}
          />

          <InvoiceStudioPaymentSection
            form={form}
            patchForm={studio.patchForm}
            effectiveCreditMode={studio.effectiveCreditMode}
            totals={totals}
          />
        </div>
      </PkFullscreenDialog>

      <InvoiceItemPickerModal
        open={studio.itemDialogOpen}
        mode={studio.itemDialogMode}
        onModeChange={studio.setItemDialogMode}
        onClose={() => studio.setItemDialogOpen(false)}
        hasInventario={studio.hasInventario}
        products={products}
        cart={form.cart}
        rawSubtotal={totals.rawSubtotal}
        onAddProduct={studio.addProductToCart}
        onAddService={studio.addServiceToCart}
      />

      <InvoiceComandaPickerModal
        open={studio.comandaDialogOpen}
        onClose={() => studio.setComandaDialogOpen(false)}
        orders={studio.openComandaOrders}
        selectedTableId={form.linkedTableId}
        onSelectOrder={studio.handleSelectComandaOrder}
      />
    </>
  );
};
