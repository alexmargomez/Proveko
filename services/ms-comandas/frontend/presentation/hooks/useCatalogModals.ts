import { useCallback, useState } from 'react';
import { useToast } from '@platform/ui-sdk';
import {
  saveMenuItemAction,
  saveTableAction,
  saveWaiterAction,
} from '../../application/actions';
import type {
  DiningTable,
  MenuItem,
  MenuItemFormDraft,
  TableFormDraft,
  WaiterFormDraft,
  WaiterRecord,
} from '../../domain/models';
import type { ComandasRepository } from '../../domain/ports';

interface UseCatalogModalsOptions {
  repository: ComandasRepository;
  run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  reload: () => Promise<void>;
  waiters: WaiterRecord[];
  onTableCreated: (table: DiningTable) => void;
  onWaiterCreated: (waiter: WaiterRecord) => void;
}

const EMPTY_TABLE_DRAFT: TableFormDraft = {
  name: '',
  zone: 'Salón Principal',
  waiter: '',
  capacity: '4',
};

const EMPTY_DISH_DRAFT: MenuItemFormDraft = {
  name: '',
  category: 'Restaurante — Fuertes',
  price: '',
  taxPct: '8',
};

const EMPTY_WAITER_DRAFT: WaiterFormDraft = {
  fullName: '',
  docId: '',
  phone: '',
  zone: 'Salón Principal',
  shift: 'Turno Completo',
  active: 'true',
};

export function useCatalogModals({
  repository,
  run,
  reload,
  waiters,
  onTableCreated,
  onWaiterCreated,
}: UseCatalogModalsOptions) {
  const { toast } = useToast();

  const [showTableModal, setShowTableModal] = useState(false);
  const [editingTable, setEditingTable] = useState<DiningTable | null>(null);
  const [tableDraft, setTableDraft] = useState<TableFormDraft>(EMPTY_TABLE_DRAFT);

  const [showDishModal, setShowDishModal] = useState(false);
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [dishDraft, setDishDraft] = useState<MenuItemFormDraft>(EMPTY_DISH_DRAFT);

  const [showWaiterModal, setShowWaiterModal] = useState(false);
  const [editingWaiter, setEditingWaiter] = useState<WaiterRecord | null>(null);
  const [waiterDraft, setWaiterDraft] = useState<WaiterFormDraft>(EMPTY_WAITER_DRAFT);

  const openCreateTableModal = useCallback(() => {
    setEditingTable(null);
    setTableDraft({
      ...EMPTY_TABLE_DRAFT,
      waiter: waiters.find((w) => w.active)?.fullName || '',
    });
    setShowTableModal(true);
  }, [waiters]);

  const openEditTableModal = useCallback((tbl: DiningTable) => {
    setEditingTable(tbl);
    setTableDraft({
      name: tbl.name,
      zone: tbl.zone || 'Salón Principal',
      capacity: String(tbl.guests && tbl.guests > 0 ? tbl.guests : 4),
      waiter: tbl.waiter || '',
    });
    setShowTableModal(true);
  }, []);

  const closeTableModal = useCallback(() => {
    setShowTableModal(false);
    setEditingTable(null);
  }, []);

  const handleSaveTable = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void run(async () => {
        try {
          const res = await saveTableAction(
            repository,
            tableDraft,
            editingTable ? editingTable.id : null
          );
          if (!res.ok) {
            toast(res.error);
            return;
          }
          if (editingTable) {
            toast(`Mesa actualizada: ${res.data.name}`);
          } else {
            toast(`Mesa registrada: ${res.data.name}`);
            onTableCreated(res.data);
          }
          closeTableModal();
          await reload();
        } catch (err) {
          toast(err instanceof Error ? err.message : 'Error al guardar la mesa');
        }
      });
    },
    [closeTableModal, editingTable, onTableCreated, reload, repository, run, tableDraft, toast]
  );

  const openCreateDishModal = useCallback(() => {
    setEditingDish(null);
    setDishDraft(EMPTY_DISH_DRAFT);
    setShowDishModal(true);
  }, []);

  const openEditDishModal = useCallback((item: MenuItem) => {
    setEditingDish(item);
    setDishDraft({
      name: item.name,
      category: item.category || 'Restaurante — Fuertes',
      price: String(item.salePrice),
      taxPct: String(item.taxPct ?? 8),
    });
    setShowDishModal(true);
  }, []);

  const closeDishModal = useCallback(() => {
    setShowDishModal(false);
    setEditingDish(null);
  }, []);

  const handleSaveMenuItem = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void run(async () => {
        try {
          const res = await saveMenuItemAction(
            repository,
            dishDraft,
            editingDish ? editingDish.id : null
          );
          if (!res.ok) {
            toast(res.error);
            return;
          }
          toast(
            editingDish
              ? `Carta actualizada: ${res.data.name}`
              : `Agregado a la carta: ${res.data.name}`
          );
          closeDishModal();
          await reload();
        } catch (err) {
          toast(err instanceof Error ? err.message : 'Error al guardar en la carta');
        }
      });
    },
    [closeDishModal, dishDraft, editingDish, reload, repository, run, toast]
  );

  const openCreateWaiterModal = useCallback(() => {
    setEditingWaiter(null);
    setWaiterDraft(EMPTY_WAITER_DRAFT);
    setShowWaiterModal(true);
  }, []);

  const openEditWaiterModal = useCallback((w: WaiterRecord) => {
    setEditingWaiter(w);
    setWaiterDraft({
      fullName: w.fullName,
      docId: w.docId || '',
      phone: w.phone || '',
      zone: w.zone || 'Salón Principal',
      shift: w.shift || 'Turno Completo',
      active: w.active ? 'true' : 'false',
    });
    setShowWaiterModal(true);
  }, []);

  const closeWaiterModal = useCallback(() => {
    setShowWaiterModal(false);
    setEditingWaiter(null);
  }, []);

  const handleSaveWaiter = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void run(async () => {
        try {
          const res = await saveWaiterAction(
            repository,
            waiterDraft,
            editingWaiter ? editingWaiter.id : null
          );
          if (!res.ok) {
            toast(res.error);
            return;
          }
          if (editingWaiter) {
            toast(`Mesero actualizado: ${res.data.fullName}`);
          } else {
            toast(`Mesero registrado: ${res.data.fullName}`);
            onWaiterCreated(res.data);
            if (showTableModal) {
              setTableDraft((prev) => ({ ...prev, waiter: res.data.fullName }));
            }
          }
          closeWaiterModal();
          await reload();
        } catch (err) {
          toast(err instanceof Error ? err.message : 'Error al guardar el mesero');
        }
      });
    },
    [
      closeWaiterModal,
      editingWaiter,
      onWaiterCreated,
      reload,
      repository,
      run,
      showTableModal,
      toast,
      waiterDraft,
    ]
  );

  return {
    showTableModal,
    editingTable,
    tableDraft,
    setTableDraft,
    openCreateTableModal,
    openEditTableModal,
    closeTableModal,
    handleSaveTable,
    showDishModal,
    editingDish,
    dishDraft,
    setDishDraft,
    openCreateDishModal,
    openEditDishModal,
    closeDishModal,
    handleSaveMenuItem,
    showWaiterModal,
    editingWaiter,
    waiterDraft,
    setWaiterDraft,
    openCreateWaiterModal,
    openEditWaiterModal,
    closeWaiterModal,
    handleSaveWaiter,
  };
}
