import React, { useMemo } from 'react';
import { useSession, type CapabilityModalProps } from '@platform/ui-sdk';
import { createImpresionesActions } from './application/actions';
import { createHttpImpresionesRepository } from './infrastructure/httpRepository';
import { DocumentPrintCapabilityModal as DocumentPrintCapabilityView } from './presentation/components/DocumentPrintCapabilityModal';
import { ImpresionesWorkspace } from './presentation/pages/ImpresionesWorkspace';

export const ImpresionesRootView: React.FC = () => {
  const session = useSession();

  const actions = useMemo(() => {
    const repository = createHttpImpresionesRepository({
      apiGet: session.apiGet,
      apiGetText: session.apiGetText,
      apiPost: session.apiPost,
      apiPut: session.apiPut,
      apiDelete: session.apiDelete,
    });
    return createImpresionesActions(repository);
  }, [session.apiGet, session.apiGetText, session.apiPost, session.apiPut, session.apiDelete]);

  return <ImpresionesWorkspace actions={actions} />;
};

export const DocumentPrintCapabilityModal: React.FC<CapabilityModalProps> = (props) => {
  const session = useSession();

  const actions = useMemo(() => {
    const repository = createHttpImpresionesRepository(
      {
        apiGet: session.apiGet,
        apiGetText: session.apiGetText,
        apiPost: session.apiPost,
        apiPut: session.apiPut,
        apiDelete: session.apiDelete,
      },
      props.apiPrefix || undefined
    );
    return createImpresionesActions(repository);
  }, [
    session.apiGet,
    session.apiGetText,
    session.apiPost,
    session.apiPut,
    session.apiDelete,
    props.apiPrefix,
  ]);

  return <DocumentPrintCapabilityView {...props} actions={actions} />;
};

export const capabilities = {
  document_print: DocumentPrintCapabilityModal,
};

export default ImpresionesRootView;
