import { useCallback, useEffect, useState } from 'react';
import { useLicensing, useNavigation, useToast } from '@platform/ui-sdk';
import {
  advanceOrderStageAction,
  loadTallerWorkspace,
} from '../../application/actions';
import { buildPosHandoffPayload } from '../../domain/documents';
import {
  EMPTY_TALLER_STATE,
  type CustomerOption,
  type ProcessSubStage,
  type TallerState,
  type WorkOrder,
} from '../../domain/models';
import type { TallerRepository } from '../../domain/ports';

export function useTallerData(
  repository: TallerRepository,
  run: <T>(fn: () => Promise<T>) => Promise<T | undefined>
) {
  const { hasService } = useLicensing();
  const { navigateTo } = useNavigation();
  const { toast } = useToast();

  const [state, setState] = useState<TallerState>(EMPTY_TALLER_STATE);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [processSubStage, setProcessSubStage] = useState<Record<string, ProcessSubStage>>({});

  const reload = useCallback(async () => {
    try {
      const snapshot = await loadTallerWorkspace(repository, hasService('ms-clientes'));
      setState(snapshot.state);
      setCustomers(snapshot.customers);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No fue posible cargar la información del taller');
    }
  }, [repository, hasService, toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleAdvanceStage = useCallback(
    (order: WorkOrder, status: string, nextSubStage?: ProcessSubStage) => {
      void run(async () => {
        try {
          await advanceOrderStageAction(repository, order.id, status);
          if (nextSubStage) {
            setProcessSubStage((prev) => ({ ...prev, [order.id]: nextSubStage }));
          }
          toast(
            nextSubStage === 'diagnostico'
              ? `Orden ${order.id} ingresada a Bahía de Diagnóstico`
              : `Orden ${order.id} actualizada a etapa "${status}"`
          );
          await reload();
        } catch (err) {
          toast(err instanceof Error ? err.message : 'No fue posible avanzar la etapa de la orden');
        }
      });
    },
    [repository, reload, run, toast]
  );

  const handleMoveDiagToRepair = useCallback(
    (order: WorkOrder) => {
      setProcessSubStage((prev) => ({ ...prev, [order.id]: 'reparacion' }));
      toast(`Orden ${order.id} trasladada a Bahía de Reparación Mecánica`);
    },
    [toast]
  );

  const handleSendOrderToPos = useCallback(
    (order: WorkOrder) => {
      if (!hasService('ms-facturacion')) {
        toast('El servicio de Facturación POS no está activo en la suscripción actual');
        return;
      }
      navigateTo('ms-facturacion', 'pos_mostrador', buildPosHandoffPayload(order));
      toast(`Orden ${order.id} transferida a Caja POS para facturación`);
    },
    [hasService, navigateTo, toast]
  );

  return {
    state,
    customers,
    processSubStage,
    reload,
    handleAdvanceStage,
    handleMoveDiagToRepair,
    handleSendOrderToPos,
  };
}
