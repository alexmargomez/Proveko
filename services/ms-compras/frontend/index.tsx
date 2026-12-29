import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createComprasActions } from './application/actions';
import { createHttpComprasRepository } from './infrastructure/httpRepository';
import { ComprasPage } from './presentation/pages/ComprasPage';

export const ComprasRootView: React.FC = () => {
  const session = useSession();
  const actions = useMemo(() => {
    const repository = createHttpComprasRepository(session);
    return createComprasActions(repository);
  }, [session.apiGet, session.apiGetText, session.apiPost, session.apiPut, session.apiDelete]);

  return <ComprasPage actions={actions} />;
};

export default ComprasRootView;
