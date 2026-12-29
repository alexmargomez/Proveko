import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createHttpComandasRepository } from './infrastructure/httpRepository';
import { ComandasPage } from './presentation/pages/ComandasPage';

export const ComandasRootView: React.FC = () => {
  const session = useSession();
  const repository = useMemo(() => createHttpComandasRepository(session), [session]);
  return <ComandasPage repository={repository} />;
};

export default ComandasRootView;
