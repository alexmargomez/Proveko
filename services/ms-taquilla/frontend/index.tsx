import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createHttpTaquillaRepository } from './infrastructure/httpRepository';
import { TaquillaPage } from './presentation/pages/TaquillaPage';

export const TaquillaRootView: React.FC = () => {
  const session = useSession();
  const repository = useMemo(() => createHttpTaquillaRepository(session), [session]);
  return <TaquillaPage repository={repository} />;
};

export default TaquillaRootView;
