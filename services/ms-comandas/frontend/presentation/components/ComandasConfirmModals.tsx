import React from 'react';
import { PkConfirmModal } from '@platform/ui-sdk';
import type { DiningTable, MenuItem, OrderItem, WaiterRecord } from '../../domain/models';

interface ComandasConfirmModalsProps {
  busy: boolean;
  itemToDelete: { table: DiningTable; item: OrderItem } | null;
  onConfirmRemoveItem: () => void;
  onCancelRemoveItem: () => void;
  tableToDelete: DiningTable | null;
  onConfirmDeleteTable: () => void;
  onCancelDeleteTable: () => void;
  dishToDelete: MenuItem | null;
  onConfirmDeleteDish: () => void;
  onCancelDeleteDish: () => void;
  waiterToDelete: WaiterRecord | null;
  onConfirmDeleteWaiter: () => void;
  onCancelDeleteWaiter: () => void;
}

export const ComandasConfirmModals: React.FC<ComandasConfirmModalsProps> = ({
  busy,
  itemToDelete,
  onConfirmRemoveItem,
  onCancelRemoveItem,
  tableToDelete,
  onConfirmDeleteTable,
  onCancelDeleteTable,
  dishToDelete,
  onConfirmDeleteDish,
  onCancelDeleteDish,
  waiterToDelete,
  onConfirmDeleteWaiter,
  onCancelDeleteWaiter,
}) => (
  <>
    <PkConfirmModal
      open={Boolean(itemToDelete)}
      title="Retirar Línea de la Comanda"
      message={
        itemToDelete
          ? `¿Confirmas retirar "${itemToDelete.item.name}" (${itemToDelete.item.qty} und.) de ${itemToDelete.table.name}?`
          : ''
      }
      confirmLabel="Retirar Línea"
      busy={busy}
      onConfirm={onConfirmRemoveItem}
      onCancel={onCancelRemoveItem}
    />

    <PkConfirmModal
      open={Boolean(tableToDelete)}
      title="Eliminar Mesa del Catálogo"
      message={
        tableToDelete
          ? `¿Confirmas eliminar "${tableToDelete.name}" (${tableToDelete.zone}) del plano y catálogo?`
          : ''
      }
      confirmLabel="Eliminar Mesa"
      busy={busy}
      onConfirm={onConfirmDeleteTable}
      onCancel={onCancelDeleteTable}
    />

    <PkConfirmModal
      open={Boolean(dishToDelete)}
      title="Eliminar Ítem de la Carta"
      message={
        dishToDelete
          ? `¿Confirmas eliminar "${dishToDelete.name}" (${dishToDelete.code}) de la carta gastronómica?`
          : ''
      }
      confirmLabel="Eliminar de Carta"
      busy={busy}
      onConfirm={onConfirmDeleteDish}
      onCancel={onCancelDeleteDish}
    />

    <PkConfirmModal
      open={Boolean(waiterToDelete)}
      title="Eliminar Mesero del Directorio"
      message={
        waiterToDelete
          ? `¿Confirmas retirar a "${waiterToDelete.fullName}" (${waiterToDelete.code}) del directorio de personal?`
          : ''
      }
      confirmLabel="Eliminar Mesero"
      busy={busy}
      onConfirm={onConfirmDeleteWaiter}
      onCancel={onCancelDeleteWaiter}
    />
  </>
);
