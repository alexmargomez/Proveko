import React from 'react';
import {
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkSelect,
  PkSimpleSelect,
  PkTypeCards,
  formatCop,
} from '@platform/ui-sdk';
import {
  CREDIT_TERM_OPTIONS,
  ORDER_STUDIO_OPTIONS,
  type InventoryProductItem,
  type InventoryWarehouseItem,
  type OrderStudioType,
  type Supplier,
} from '../../domain/models';

export interface OrderStudioDialogProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly nextOrderCode: string;
  readonly orderStudioType: OrderStudioType;
  readonly onOrderStudioTypeChange: (type: OrderStudioType) => void;
  readonly previewTotalOrder: number;
  readonly suppliers: Supplier[];
  readonly supplierId: string;
  readonly onSupplierIdChange: (id: string) => void;
  readonly canManageSuppliers: boolean;
  readonly onOpenQuickSupplierModal: () => void;
  readonly invWarehouses: InventoryWarehouseItem[];
  readonly warehouseId: string;
  readonly onWarehouseIdChange: (id: string) => void;
  readonly manualWarehouseName: string;
  readonly onManualWarehouseNameChange: (val: string) => void;
  readonly creditTerm: string;
  readonly onCreditTermChange: (val: string) => void;
  readonly costCenterNote: string;
  readonly onCostCenterNoteChange: (val: string) => void;
  readonly useCatalogMode: boolean;
  readonly invProducts: InventoryProductItem[];
  readonly productId: string;
  readonly onProductChange: (id: string) => void;
  readonly manualProductCode: string;
  readonly onManualProductCodeChange: (val: string) => void;
  readonly manualProductName: string;
  readonly onManualProductNameChange: (val: string) => void;
  readonly qty: string;
  readonly onQtyChange: (val: string) => void;
  readonly unitCost: string;
  readonly onUnitCostChange: (val: string) => void;
  readonly onClose: () => void;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const OrderStudioDialog: React.FC<OrderStudioDialogProps> = ({
  open,
  busy,
  nextOrderCode,
  orderStudioType,
  onOrderStudioTypeChange,
  previewTotalOrder,
  suppliers,
  supplierId,
  onSupplierIdChange,
  canManageSuppliers,
  onOpenQuickSupplierModal,
  invWarehouses,
  warehouseId,
  onWarehouseIdChange,
  manualWarehouseName,
  onManualWarehouseNameChange,
  creditTerm,
  onCreditTermChange,
  costCenterNote,
  onCostCenterNoteChange,
  useCatalogMode,
  invProducts,
  productId,
  onProductChange,
  manualProductCode,
  onManualProductCodeChange,
  manualProductName,
  onManualProductNameChange,
  qty,
  onQtyChange,
  unitCost,
  onUnitCostChange,
  onClose,
  onSubmit,
}) => (
  <PkFullscreenDialog
    open={open}
    title="Estudio de Emisión de Orden de Compra y Recepción"
    subtitle="Selecciona la modalidad de abastecimiento para sincronizar existencias en bodega o programar obligación CxP."
    badge={{ label: nextOrderCode, tone: 'emerald' }}
    onClose={onClose}
    subheader={
      <PkTypeCards
        label="Modalidad Operativa y Financiera de la Orden"
        options={ORDER_STUDIO_OPTIONS}
        value={orderStudioType}
        onChange={(key) => onOrderStudioTypeChange(key as OrderStudioType)}
      />
    }
    footerLeft={
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <span className="pk-badge pk-badge-blue">{nextOrderCode}</span>
        <span style={{ fontSize: 15, fontWeight: 900, color: '#0f172a' }}>
          Total Orden: {formatCop(previewTotalOrder)}
        </span>
      </div>
    }
    footerActions={
      <>
        <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
          Cancelar
        </button>
        <button type="submit" form="pk-fs-order-form" className="pk-btn pk-btn-emerald" disabled={busy}>
          {busy ? 'Procesando...' : '📥 Emitir Orden de Compra'}
        </button>
      </>
    }
  >
    <form id="pk-fs-order-form" onSubmit={onSubmit} className="pk-stack">
      <div className="pk-card" style={{ overflow: 'visible' }}>
        <div className="pk-card-head">
          <div className="pk-card-title">🏢 Proveedor Adjudicado y Centro de Recepción</div>
        </div>
        <div className="pk-card-body">
          <div className="pk-form-grid">
            <PkAutoCodeInput label="Consecutivo Orden" value={nextOrderCode} />

            <PkSelect
              label="Proveedor Homologado *"
              items={suppliers}
              value={supplierId}
              onChange={onSupplierIdChange}
              getValue={(s) => s.id}
              getLabel={(s) => `${s.code} — ${s.name} (${s.nit})`}
              onCreateNew={canManageSuppliers ? onOpenQuickSupplierModal : undefined}
              createLabel="+ Nuevo Proveedor"
              searchable
            />

            {invWarehouses.length > 0 ? (
              <PkSelect
                label="Bodega de Recepción *"
                items={invWarehouses}
                value={warehouseId}
                onChange={onWarehouseIdChange}
                getValue={(w) => w.id}
                getLabel={(w) => `${w.code} — ${w.name}${w.city ? ` (${w.city})` : ''}`}
                searchable
              />
            ) : (
              <div className="pk-field">
                <label>Bodega / Centro Destino</label>
                <input
                  value={manualWarehouseName}
                  onChange={(e) => onManualWarehouseNameChange(e.target.value)}
                  placeholder="Bodega Principal"
                />
              </div>
            )}

            {orderStudioType === 'CREDITO_CXP' && (
              <PkSimpleSelect
                label="Plazo Financiero Pactado (CxP)"
                options={CREDIT_TERM_OPTIONS}
                value={creditTerm}
                onChange={onCreditTermChange}
                searchable={false}
              />
            )}

            {orderStudioType === 'INSUMOS_GASTO' && (
              <div className="pk-field">
                <label>Centro de Costo / Área Destino</label>
                <input
                  value={costCenterNote}
                  onChange={(e) => onCostCenterNoteChange(e.target.value)}
                  placeholder="Operación Principal"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="pk-card" style={{ overflow: 'visible' }}>
        <div className="pk-card-head">
          <div className="pk-card-title">📦 Ítem Negociado, Cantidades y Costo Unitario</div>
        </div>
        <div className="pk-card-body">
          <div className="pk-form-grid">
            {useCatalogMode ? (
              <div className="pk-col-span-full">
                <PkSelect
                  label="Referencia del Catálogo de Almacén *"
                  items={invProducts}
                  value={productId}
                  onChange={onProductChange}
                  getValue={(p) => p.id}
                  getLabel={(p) => `${p.code} — ${p.name} (Stock actual: ${p.stock})`}
                  searchable
                />
              </div>
            ) : (
              <>
                <div className="pk-field">
                  <label>Referencia / Código Artículo</label>
                  <input
                    value={manualProductCode}
                    onChange={(e) => onManualProductCodeChange(e.target.value)}
                    placeholder="Ej: INS-010"
                  />
                </div>
                <div className="pk-field pk-col-span-2">
                  <label>Descripción del Producto o Insumo *</label>
                  <input
                    required
                    value={manualProductName}
                    onChange={(e) => onManualProductNameChange(e.target.value)}
                    placeholder="Ej: Caja de resmas corporativas carta"
                  />
                </div>
              </>
            )}

            <div className="pk-field">
              <label>Cantidad a Ingresar *</label>
              <input
                required
                type="number"
                min="0.01"
                step="any"
                value={qty}
                onChange={(e) => onQtyChange(e.target.value)}
              />
            </div>

            <div className="pk-field">
              <label>Costo Unitario Compra ($) *</label>
              <input
                required
                type="number"
                min="1"
                step="any"
                value={unitCost}
                onChange={(e) => onUnitCostChange(e.target.value)}
              />
            </div>

            <div className="pk-field">
              <label>Subtotal Liquidado</label>
              <input
                readOnly
                value={formatCop(previewTotalOrder)}
                style={{ background: '#f8fafc', fontWeight: 800 }}
              />
            </div>
          </div>
        </div>
      </div>
    </form>
  </PkFullscreenDialog>
);
