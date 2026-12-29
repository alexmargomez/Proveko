import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createHoteleriaActions } from './application/actions';
import { createHttpHoteleriaRepository } from './infrastructure/httpRepository';
import { HoteleriaPage } from './presentation/pages/HoteleriaPage';

export const HoteleriaRootView: React.FC = () => {
  const session = useSession();
  const actions = useMemo(() => {
    const repository = createHttpHoteleriaRepository(session);
    return createHoteleriaActions(repository);
  }, [session.apiGet, session.apiGetText, session.apiPost, session.apiPut, session.apiDelete]);

  return <HoteleriaPage actions={actions} />;
};

export default HoteleriaRootView;
