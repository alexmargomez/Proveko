import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createHttpInventarioRepository } from './infrastructure/httpRepository';
import { InventarioWorkspace } from './presentation/pages/InventarioWorkspace';

export const InventarioRootView: React.FC = () => {
  const session = useSession();
  const repository = useMemo(() => createHttpInventarioRepository(session), [session]);

  return <InventarioWorkspace repository={repository} />;
};

export default InventarioRootView;
