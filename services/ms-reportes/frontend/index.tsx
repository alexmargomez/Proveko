import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createHttpReportesRepository } from './infrastructure/httpRepository';
import { ReportesHubPage } from './presentation/pages/ReportesHubPage';

export const ReportesRootView: React.FC = () => {
  const session = useSession();
  const repository = useMemo(() => createHttpReportesRepository(session), [session]);
  return <ReportesHubPage repository={repository} />;
};

export default ReportesRootView;
