import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createHttpNominaRepository } from './infrastructure/httpRepository';
import { NominaPage } from './presentation/pages/NominaPage';

export const NominaRootView: React.FC = () => {
  const session = useSession();
  const repository = useMemo(() => createHttpNominaRepository(session), [session]);
  return <NominaPage repository={repository} />;
};

export default NominaRootView;
