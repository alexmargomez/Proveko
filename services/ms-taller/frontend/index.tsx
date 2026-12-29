import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createHttpTallerRepository } from './infrastructure/httpRepository';
import { TallerPage } from './presentation/pages/TallerPage';

export const TallerRootView: React.FC = () => {
  const session = useSession();
  const repository = useMemo(() => createHttpTallerRepository(session), [session]);
  return <TallerPage repository={repository} />;
};

export default TallerRootView;
