import { useCallback, useState, type FormEvent } from 'react';
import { formatCop, useToast } from '@platform/ui-sdk';
import { registerWorkerAction, settleWorkerAction } from '../../application/actions';
import type { Worker } from '../../domain/models';
import type { TallerRepository } from '../../domain/ports';

interface UseWorkerFormParams {
  repository: TallerRepository;
  run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  reload: () => Promise<void>;
}

export function useWorkerForm({ repository, run, reload }: UseWorkerFormParams) {
  const { toast } = useToast();

  const [workerStudioOpen, setWorkerStudioOpen] = useState(false);
  const [wkName, setWkName] = useState('');
  const [wkDoc, setWkDoc] = useState('');
  const [wkSpecialty, setWkSpecialty] = useState('Mecánica General e Inyección');
  const [wkCommission, setWkCommission] = useState('40');
  const [wkPhone, setWkPhone] = useState('');
  const [workerToSettle, setWorkerToSettle] = useState<Worker | null>(null);

  const handleCreateWorker = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      void run(async () => {
        try {
          const outcome = await registerWorkerAction(repository, {
            name: wkName,
            docNumber: wkDoc,
            specialty: wkSpecialty,
            commissionPct: wkCommission,
            phone: wkPhone,
          });
          if (!outcome.ok) {
            toast(outcome.error);
            return;
          }
          toast(`Especialista registrado: ${outcome.data.name} (${outcome.data.code})`);
          setWkName('');
          setWkDoc('');
          setWkPhone('');
          setWorkerStudioOpen(false);
          await reload();
        } catch (err) {
          toast(err instanceof Error ? err.message : 'Error al registrar el especialista');
        }
      });
    },
    [reload, repository, run, toast, wkCommission, wkDoc, wkName, wkPhone, wkSpecialty]
  );

  const confirmSettleWorker = useCallback(() => {
    if (!workerToSettle) return;
    const wk = workerToSettle;
    void run(async () => {
      try {
        const settlement = await settleWorkerAction(repository, wk.id);
        toast(`Comisión liquidada (${settlement.id}): ${formatCop(settlement.technicianPayout)}`);
        setWorkerToSettle(null);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible liquidar la comisión');
      }
    });
  }, [reload, repository, run, toast, workerToSettle]);

  return {
    workerStudioOpen,
    setWorkerStudioOpen,
    wkName,
    setWkName,
    wkDoc,
    setWkDoc,
    wkSpecialty,
    setWkSpecialty,
    wkCommission,
    setWkCommission,
    wkPhone,
    setWkPhone,
    workerToSettle,
    setWorkerToSettle,
    handleCreateWorker,
    confirmSettleWorker,
  };
}
