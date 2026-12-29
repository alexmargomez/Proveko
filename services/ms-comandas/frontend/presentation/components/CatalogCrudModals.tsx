import React from 'react';
import { PkAutoCodeInput, PkModal, PkSelect, PkSimpleSelect } from '@platform/ui-sdk';
import {
  DISH_CATEGORY_OPTIONS,
  DISH_TAX_OPTIONS,
  TABLE_ZONE_OPTIONS,
  WAITER_SHIFT_OPTIONS,
  type DiningTable,
  type MenuItem,
  type MenuItemFormDraft,
  type TableFormDraft,
  type WaiterFormDraft,
  type WaiterRecord,
} from '../../domain/models';
import type { WaiterSelectOption } from './OrderStudioChannelForm';

interface CatalogCrudModalsProps {
  busy: boolean;
  nextMenuCode: string;
  nextWaiterCode: string;
  waiterSelectItems: WaiterSelectOption[];
  showTableModal: boolean;
  editingTable: DiningTable | null;
  tableDraft: TableFormDraft;
  onTableDraftChange: (next: TableFormDraft) => void;
  onCloseTableModal: () => void;
  onSaveTable: (e: React.FormEvent) => void;
  onOpenCreateWaiter: () => void;
  showDishModal: boolean;
  editingDish: MenuItem | null;
  dishDraft: MenuItemFormDraft;
  onDishDraftChange: (next: MenuItemFormDraft) => void;
  onCloseDishModal: () => void;
  onSaveDish: (e: React.FormEvent) => void;
  showWaiterModal: boolean;
  editingWaiter: WaiterRecord | null;
  waiterDraft: WaiterFormDraft;
  onWaiterDraftChange: (next: WaiterFormDraft) => void;
  onCloseWaiterModal: () => void;
  onSaveWaiter: (e: React.FormEvent) => void;
}

export const CatalogCrudModals: React.FC<CatalogCrudModalsProps> = ({
  busy,
  nextMenuCode,
  nextWaiterCode,
  waiterSelectItems,
  showTableModal,
  editingTable,
  tableDraft,
  onTableDraftChange,
  onCloseTableModal,
  onSaveTable,
  onOpenCreateWaiter,
  showDishModal,
  editingDish,
  dishDraft,
  onDishDraftChange,
  onCloseDishModal,
  onSaveDish,
  showWaiterModal,
  editingWaiter,
  waiterDraft,
  onWaiterDraftChange,
  onCloseWaiterModal,
  onSaveWaiter,
}) => (
  <>
    <PkModal
      open={showTableModal}
      title={editingTable ? `Editar ${editingTable.name}` : 'Registrar Nueva Mesa'}
      onClose={onCloseTableModal}
    >
      <form onSubmit={onSaveTable} className="pk-form-grid cols-2">
        <div className="pk-field">
          <label>Nombre o Número de Mesa *</label>
          <input
            required
            value={tableDraft.name}
            onChange={(e) => onTableDraftChange({ ...tableDraft, name: e.target.value })}
            placeholder="Ej: Mesa 5 / Reservado VIP 3"
          />
        </div>
        <PkSimpleSelect
          label="Zona / Ambiente"
          value={tableDraft.zone}
          onChange={(zone) => onTableDraftChange({ ...tableDraft, zone })}
          options={TABLE_ZONE_OPTIONS}
        />
        <div className="pk-field">
          <label>Capacidad (Puestos)</label>
          <input
            type="number"
            min="1"
            max="30"
            value={tableDraft.capacity}
            onChange={(e) => onTableDraftChange({ ...tableDraft, capacity: e.target.value })}
          />
        </div>
        <PkSelect
          label="Mesero Asignado"
          items={waiterSelectItems}
          value={tableDraft.waiter}
          onChange={(waiter) => onTableDraftChange({ ...tableDraft, waiter })}
          getValue={(w) => w.value}
          getLabel={(w) => w.label}
          onCreateNew={onOpenCreateWaiter}
          createLabel="+ Nuevo Mesero"
          searchable
        />
        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onCloseTableModal} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Guardando...' : editingTable ? 'Guardar Cambios' : 'Crear Mesa'}
          </button>
        </div>
      </form>
    </PkModal>

    <PkModal
      open={showDishModal}
      title={
        editingDish
          ? `Editar ${editingDish.code} — ${editingDish.name}`
          : 'Agregar Servicio, Plato o Bebida a la Carta'
      }
      onClose={onCloseDishModal}
    >
      <form onSubmit={onSaveDish} className="pk-form-grid cols-2">
        <PkAutoCodeInput label="Código Carta" value={editingDish ? editingDish.code : nextMenuCode} />
        <div className="pk-field">
          <label>Nombre del Plato, Bebida o Servicio *</label>
          <input
            required
            value={dishDraft.name}
            onChange={(e) => onDishDraftChange({ ...dishDraft, name: e.target.value })}
            placeholder="Ej: Cazuela de Mariscos / Descorche"
          />
        </div>
        <PkSimpleSelect
          label="Categoría"
          value={dishDraft.category}
          onChange={(category) => onDishDraftChange({ ...dishDraft, category })}
          options={DISH_CATEGORY_OPTIONS}
        />
        <div className="pk-field">
          <label>Precio de Venta (COP) *</label>
          <input
            required
            type="number"
            min="100"
            step="100"
            value={dishDraft.price}
            onChange={(e) => onDishDraftChange({ ...dishDraft, price: e.target.value })}
            placeholder="Ej: 46000"
          />
        </div>
        <div className="pk-col-span-full">
          <PkSimpleSelect
            label="Impoconsumo / IVA (%)"
            value={dishDraft.taxPct}
            onChange={(taxPct) => onDishDraftChange({ ...dishDraft, taxPct })}
            options={DISH_TAX_OPTIONS}
          />
        </div>
        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onCloseDishModal} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Guardando...' : editingDish ? 'Guardar Cambios' : 'Guardar en Carta'}
          </button>
        </div>
      </form>
    </PkModal>

    <PkModal
      open={showWaiterModal}
      title={
        editingWaiter
          ? `Editar Mesero ${editingWaiter.code}`
          : 'Registrar Nuevo Mesero o Personal de Atención'
      }
      onClose={onCloseWaiterModal}
    >
      <form onSubmit={onSaveWaiter} className="pk-form-grid cols-2">
        <PkAutoCodeInput
          label="Código Mesero"
          value={editingWaiter ? editingWaiter.code : nextWaiterCode}
        />
        <div className="pk-field">
          <label>Nombre Completo *</label>
          <input
            required
            value={waiterDraft.fullName}
            onChange={(e) => onWaiterDraftChange({ ...waiterDraft, fullName: e.target.value })}
            placeholder="Ej: Camila Restrepo"
          />
        </div>
        <div className="pk-field">
          <label>Documento de Identidad</label>
          <input
            value={waiterDraft.docId}
            onChange={(e) => onWaiterDraftChange({ ...waiterDraft, docId: e.target.value })}
            placeholder="Ej: 1.037.612.845"
          />
        </div>
        <div className="pk-field">
          <label>Teléfono / Celular</label>
          <input
            value={waiterDraft.phone}
            onChange={(e) => onWaiterDraftChange({ ...waiterDraft, phone: e.target.value })}
            placeholder="Ej: 312 458 9021"
          />
        </div>
        <PkSimpleSelect
          label="Ambiente / Zona Principal"
          value={waiterDraft.zone}
          onChange={(zone) => onWaiterDraftChange({ ...waiterDraft, zone })}
          options={TABLE_ZONE_OPTIONS}
        />
        <PkSimpleSelect
          label="Turno Asignado"
          value={waiterDraft.shift}
          onChange={(shift) => onWaiterDraftChange({ ...waiterDraft, shift })}
          options={WAITER_SHIFT_OPTIONS}
        />
        {editingWaiter && (
          <div className="pk-col-span-full">
            <PkSimpleSelect
              label="Estado Operativo"
              value={waiterDraft.active}
              onChange={(active) => onWaiterDraftChange({ ...waiterDraft, active })}
              options={[
                { value: 'true', label: 'Activo en Turno' },
                { value: 'false', label: 'Inactivo / Descanso' },
              ]}
            />
          </div>
        )}
        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onCloseWaiterModal} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Guardando...' : editingWaiter ? 'Guardar Cambios' : 'Registrar Mesero'}
          </button>
        </div>
      </form>
    </PkModal>
  </>
);
