import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createHttpCajaRepository } from './infrastructure/httpRepository';
import { CajaPage } from './presentation/pages/CajaPage';

export const CajaRootView: React.FC = () => {
  const session = useSession();
  const repository = useMemo(() => createHttpCajaRepository(session), [session]);
  return <CajaPage repository={repository} />;
};

export default CajaRootView;
