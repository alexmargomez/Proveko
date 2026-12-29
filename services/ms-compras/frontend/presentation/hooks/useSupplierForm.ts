import { useCallback, useState } from 'react';
import type { ComprasActions } from '../../application/actions';
import type { Supplier, SupplierStudioType } from '../../domain/models';

export interface UseSupplierFormParams {
  readonly actions: ComprasActions;
  readonly run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  readonly toast: (msg: string) => void;
  readonly reload: () => Promise<void>;
  readonly onSupplierCreated: (supplierId: string) => void;
}

export const useSupplierForm = ({
  actions,
  run,
  toast,
  reload,
  onSupplierCreated,
}: UseSupplierFormParams) => {
  const [supplierStudioOpen, setSupplierStudioOpen] = useState(false);
  const [supplierStudioType, setSupplierStudioType] = useState<SupplierStudioType>('MAYORISTA');
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);

  const [supNit, setSupNit] = useState('');
  const [supName, setSupName] = useState('');
  const [supCity, setSupCity] = useState('Bogotá D.C.');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');

  const submitNewSupplier = useCallback(
    async (fromQuickModal: boolean) => {
      await run(async () => {
        const result = await actions.registerSupplier({
          nit: supNit,
          name: supName,
          city: supCity,
          phone: supPhone,
          email: supEmail,
        });
        if (!result.ok) {
          toast(result.error);
          return;
        }
        toast('Proveedor homologado registrado en el directorio.');
        setSupNit('');
        setSupName('');
        setSupPhone('');
        setSupEmail('');
        if (fromQuickModal) {
          setSupplierModalOpen(false);
        } else {
          setSupplierStudioOpen(false);
        }
        await reload();
        if (result.supplier?.id) {
          onSupplierCreated(result.supplier.id);
        }
      });
    },
    [actions, onSupplierCreated, reload, run, supCity, supEmail, supName, supNit, supPhone, toast]
  );

  const handleConfirmDeleteSupplier = useCallback(() => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    void run(async () => {
      await actions.removeSupplier(target.id);
      toast(`Proveedor ${target.code} eliminado.`);
      setDeleteTarget(null);
      await reload();
    });
  }, [actions, deleteTarget, reload, run, toast]);

  return {
    supplierStudioOpen,
    setSupplierStudioOpen,
    supplierStudioType,
    setSupplierStudioType,
    supplierModalOpen,
    setSupplierModalOpen,
    deleteTarget,
    setDeleteTarget,
    supNit,
    setSupNit,
    supName,
    setSupName,
    supCity,
    setSupCity,
    supPhone,
    setSupPhone,
    supEmail,
    setSupEmail,
    submitNewSupplier,
    handleConfirmDeleteSupplier,
  };
};
