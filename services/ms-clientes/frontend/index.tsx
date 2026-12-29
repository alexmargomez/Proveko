import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createClientesActions } from './application/actions';
import { createHttpClientesRepository } from './infrastructure/httpRepository';
import { ClientesWorkspace } from './presentation/pages/ClientesWorkspace';

export const ClientesRootView: React.FC = () => {
  const session = useSession();

  const actions = useMemo(() => {
    const repository = createHttpClientesRepository({
      apiGet: session.apiGet,
      apiGetText: session.apiGetText,
      apiPost: session.apiPost,
      apiPut: session.apiPut,
      apiDelete: session.apiDelete,
    });
    return createClientesActions(repository);
  }, [session.apiGet, session.apiGetText, session.apiPost, session.apiPut, session.apiDelete]);

  return <ClientesWorkspace actions={actions} />;
};

export default ClientesRootView;
