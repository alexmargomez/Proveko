package templates

import "fmt"

func FrontendPackageJSON(spec ServiceSpec) string {
	return fmt.Sprintf(`{
  "name": "%s-ui",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "sync-sdk": "curl -fsSL \"${GATEWAY_URL:-http://localhost:4000}/api/v1/platform/ui-sdk.d.ts\" -o ./sdk.d.ts",
    "typecheck": "tsc --noEmit",
    "build": "tsc --noEmit && esbuild index.tsx --bundle --format=esm --target=es2020 --jsx=automatic --minify --external:react --external:react-dom --external:react/jsx-runtime --external:@platform/ui-sdk --outfile=../public/ui.js"
  },
  "devDependencies": {
    "@types/react": "^18.3.11",
    "@types/react-dom": "^18.3.1",
    "esbuild": "^0.24.0",
    "typescript": "^5.6.3"
  }
}
`, spec.ServiceKey)
}

func FrontendTsconfigJSON() string {
	return `{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "isolatedModules": true
  },
  "include": ["./**/*.ts", "./**/*.tsx"]
}
`
}

func FrontendDomainModelsTS() string {
	return `export interface ServiceRecord {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly status: string;
  readonly createdAt: string;
}

export interface CreateRecordDraft {
  readonly name: string;
}
`
}

func FrontendDomainRulesTS() string {
	return `import type { CreateRecordDraft } from './models';

export function validateRecordDraft(draft: CreateRecordDraft): string | null {
  if (!draft.name.trim()) {
    return 'El nombre del registro es obligatorio.';
  }
  return null;
}
`
}

func FrontendDomainPortsTS() string {
	return `import type { CreateRecordDraft, ServiceRecord } from './models';

export interface ServiceRepository {
  readonly listRecords: () => Promise<readonly ServiceRecord[]>;
  readonly createRecord: (draft: CreateRecordDraft) => Promise<ServiceRecord>;
}
`
}

func FrontendAppActionsTS() string {
	return `import type { CreateRecordDraft, ServiceRecord } from '../domain/models';
import type { ServiceRepository } from '../domain/ports';
import { validateRecordDraft } from '../domain/rules';

export async function loadRecordsAction(repo: ServiceRepository): Promise<readonly ServiceRecord[]> {
  return repo.listRecords();
}

export async function submitRecordAction(
  repo: ServiceRepository,
  draft: CreateRecordDraft
): Promise<ServiceRecord> {
  const err = validateRecordDraft(draft);
  if (err) throw new Error(err);
  return repo.createRecord({ name: draft.name.trim() });
}
`
}

func FrontendInfraMappersTS() string {
	return `import type { ServiceRecord } from '../domain/models';

export function mapRecordFromApi(raw: Record<string, unknown>): ServiceRecord {
  return {
    id: String(raw.id || ''),
    code: String(raw.code || ''),
    name: String(raw.name || ''),
    status: String(raw.status || 'ACTIVE'),
    createdAt: String(raw.createdAt || ''),
  };
}
`
}

func FrontendInfraRepoTS(spec ServiceSpec) string {
	return fmt.Sprintf(`import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type { CreateRecordDraft, ServiceRecord } from '../domain/models';
import type { ServiceRepository } from '../domain/ports';
import { mapRecordFromApi } from './mappers';

export function createHttpServiceRepository(baseTransport: HttpTransport): ServiceRepository {
  const scoped = createScopedTransport(baseTransport, '%s');
  return {
    async listRecords(): Promise<readonly ServiceRecord[]> {
      const resp = await scoped.apiGet<{ records?: Record<string, unknown>[] }>('/all');
      return (resp.records || []).map(mapRecordFromApi);
    },
    async createRecord(draft: CreateRecordDraft): Promise<ServiceRecord> {
      const resp = await scoped.apiPost<{ record: Record<string, unknown> }>('/records', draft);
      return mapRecordFromApi(resp.record || {});
    },
  };
}
`, spec.APIPrefix)
}

func FrontendHookTS() string {
	return `import { useCallback, useEffect, useState } from 'react';
import { useAsyncAction, useToast } from '@platform/ui-sdk';
import { loadRecordsAction, submitRecordAction } from '../../application/actions';
import type { ServiceRecord } from '../../domain/models';
import type { ServiceRepository } from '../../domain/ports';

export function useServiceState(repo: ServiceRepository) {
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();
  const [records, setRecords] = useState<readonly ServiceRecord[]>([]);
  const [name, setName] = useState('');

  const refresh = useCallback(async () => {
    const items = await loadRecordsAction(repo);
    setRecords(items);
  }, [repo]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const handleCreate = useCallback(
    async (ev: React.FormEvent) => {
      ev.preventDefault();
      await run(async () => {
        await submitRecordAction(repo, { name });
        setName('');
        toast('Registro creado correctamente.');
        await refresh();
      });
    },
    [name, refresh, repo, run, toast]
  );

  return { records, name, setName, busy, handleCreate };
}
`
}

func FrontendMainPageTSX(spec ServiceSpec) string {
	return fmt.Sprintf(`import React from 'react';
import { ModuleGate, PkKpiRow, PkLiveHeader } from '@platform/ui-sdk';
import type { ServiceRepository } from '../../domain/ports';
import { useServiceState } from '../hooks/useServiceState';

export const MainPage: React.FC<{ readonly repo: ServiceRepository }> = ({ repo }) => {
  const { records, name, setName, busy, handleCreate } = useServiceState(repo);

  return (
    <ModuleGate module="%s">
      <div className="pk-stack">
        <PkLiveHeader title="%s" subtitle="Vista operativa estandarizada" />
        <PkKpiRow items={[{ label: 'Registros activos', value: String(records.length) }]} />
        <div className="pk-card">
          <div className="pk-card-body">
            <form className="pk-form-grid" onSubmit={handleCreate}>
              <div className="pk-field">
                <label>Nombre</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nuevo registro..." />
              </div>
              <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
                {busy ? 'Guardando...' : 'Guardar'}
              </button>
            </form>
          </div>
        </div>
        <div className="pk-card">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nombre</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id}>
                    <td>{r.code}</td>
                    <td>{r.name}</td>
                    <td>{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ModuleGate>
  );
};
`, spec.ModuleKey, spec.Title)
}

func FrontendIndexTSX() string {
	return `import React, { useMemo } from 'react';
import { useSession } from '@platform/ui-sdk';
import { createHttpServiceRepository } from './infrastructure/httpRepository';
import { MainPage } from './presentation/pages/MainPage';

const ServiceRootView: React.FC = () => {
  const session = useSession();
  const repo = useMemo(() => createHttpServiceRepository(session), [session]);
  return <MainPage repo={repo} />;
};

export default ServiceRootView;
`
}
