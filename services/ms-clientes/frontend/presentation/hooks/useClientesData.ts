import { useCallback, useEffect, useState } from 'react';
import { useAsyncAction } from '@platform/ui-sdk';
import type { ClientesActions } from '../../application/actions';
import { EMPTY_CLIENTES_SNAPSHOT, type ClientesSnapshot } from '../../domain/models';

export function useClientesData(actions: ClientesActions) {
  const { busy, run } = useAsyncAction();
  const [data, setData] = useState<ClientesSnapshot>(EMPTY_CLIENTES_SNAPSHOT);

  const reload = useCallback(async () => {
    try {
      const snapshot = await actions.loadSnapshot();
      setData(snapshot);
    } catch {
      return;
    }
  }, [actions]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return {
    data,
    busy,
    run,
    reload,
  };
}
