import React, { useState } from 'react';
import { PkKpiRow, PkLiveHeader, formatCop } from '@platform/ui-sdk';
import type {
  ExogenaPackageDraft,
  PucAccount,
  RemoteEmployee,
  SaveWorkingPaperInput,
  UgppAuditInput,
  UgppAuditResult,
} from '../../domain/models';
import { Exogena1001Tab, Exogena1007Tab } from '../components/ExogenaTablesTabs';
import { UgppAuditTab } from '../components/UgppAuditTab';

export interface ExogenaUgppPageProps {
  exogenaDraft: ExogenaPackageDraft;
  defaultSmmlv: number;
  employees: RemoteEmployee[];
  accounts: PucAccount[];
  busy: boolean;
  onRefresh: () => void;
  onRunUgppAudit: (payload: UgppAuditInput) => Promise<UgppAuditResult>;
  onPostSuggestedPayrollVoucher: (result: UgppAuditResult, accounts: PucAccount[]) => Promise<void>;
  onSaveWorkingPaper: (payload: SaveWorkingPaperInput) => Promise<void>;
}

export const ExogenaUgppPage: React.FC<ExogenaUgppPageProps> = ({
  exogenaDraft,
  defaultSmmlv,
  employees,
  accounts,
  busy,
  onRefresh,
  onRunUgppAudit,
  onPostSuggestedPayrollVoucher,
  onSaveWorkingPaper,
}) => {
  const todayYM = new Date().toISOString().slice(0, 7);
  const [subTab, setSubTab] = useState<'formato_1001' | 'formato_1007' | 'ugpp'>('formato_1001');

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Pre-Auditor Exógena DIAN y Fiscalización UGPP"
        liveLabel="Ley 1393 · Art. 771-2 E.T."
        subtitle="Cruza terceros, dígitos de verificación y topes de costos deducibles para Formatos 1001/1007 y audita el tope salarial del 40% ante la UGPP."
        pills={[
          {
            key: 'formato_1001',
            label: '📑 Formato 1001 (Pagos y Retenciones)',
            count: exogenaDraft.format1001.length,
          },
          {
            key: 'formato_1007',
            label: '📈 Formato 1007 (Ingresos Brutos)',
            count: exogenaDraft.format1007.length,
          },
          { key: 'ugpp', label: '🛡️ Auditor Nómina UGPP (Tope 40%)' },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'formato_1001' | 'formato_1007' | 'ugpp')}
        extraActions={
          <button type="button" className="pk-btn pk-btn-outline" onClick={onRefresh}>
            ↻ Recalcular Cruces
          </button>
        }
      />

      <PkKpiRow
        items={[
          {
            label: 'Pagos Acumulados F. 1001',
            value: formatCop(exogenaDraft.total1001Pagos),
            color: 'var(--pk-primary)',
          },
          {
            label: 'Retenciones Cruzadas F. 1001',
            value: formatCop(exogenaDraft.total1001Ret),
            color: 'var(--pk-emerald)',
          },
          {
            label: 'Ingresos Brutos F. 1007',
            value: formatCop(exogenaDraft.total1007Ing),
            color: '#0f172a',
          },
          {
            label: 'Hallazgos Preventivos Exógena',
            value: String(exogenaDraft.alertsCount),
            color: exogenaDraft.alertsCount > 0 ? 'var(--pk-amber)' : 'var(--pk-emerald)',
          },
        ]}
      />

      {subTab === 'formato_1001' && (
        <Exogena1001Tab
          todayYM={todayYM}
          exogenaDraft={exogenaDraft}
          busy={busy}
          onSaveWorkingPaper={onSaveWorkingPaper}
        />
      )}

      {subTab === 'formato_1007' && <Exogena1007Tab exogenaDraft={exogenaDraft} />}

      {subTab === 'ugpp' && (
        <UgppAuditTab
          todayYM={todayYM}
          defaultSmmlv={defaultSmmlv}
          employees={employees}
          accounts={accounts}
          busy={busy}
          onRunUgppAudit={onRunUgppAudit}
          onPostSuggestedPayrollVoucher={onPostSuggestedPayrollVoucher}
          onSaveWorkingPaper={onSaveWorkingPaper}
        />
      )}
    </div>
  );
};
