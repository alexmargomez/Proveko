import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createBasculaActions } from './application/actions';
import { createHttpBasculaRepository } from './infrastructure/httpRepository';
import { BasculaWorkspace } from './presentation/pages/BasculaWorkspace';

export const BasculaRootView: React.FC = () => {
  const session = useSession();

  const actions = useMemo(() => {
    const repository = createHttpBasculaRepository({
      apiGet: session.apiGet,
      apiGetText: session.apiGetText,
      apiPost: session.apiPost,
      apiPut: session.apiPut,
      apiDelete: session.apiDelete,
    });
    return createBasculaActions(repository);
  }, [session.apiGet, session.apiGetText, session.apiPost, session.apiPut, session.apiDelete]);

  return <BasculaWorkspace actions={actions} />;
};

export default BasculaRootView;
