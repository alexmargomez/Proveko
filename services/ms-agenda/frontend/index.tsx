import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createHttpAgendaRepository } from './infrastructure/httpRepository';
import { AgendaPage } from './presentation/pages/AgendaPage';

export const AgendaRootView: React.FC = () => {
  const session = useSession();
  const repository = useMemo(() => createHttpAgendaRepository(session), [session]);
  return <AgendaPage repository={repository} />;
};

export default AgendaRootView;
