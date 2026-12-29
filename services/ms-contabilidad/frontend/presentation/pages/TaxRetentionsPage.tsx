import React, { useMemo, useState } from 'react';
import { PkKpiRow, PkLiveHeader, downloadCsvUtf8, formatCop } from '@platform/ui-sdk';
import type {
  AccountBalance,
  CreateRetentionInput,
  DaneMunicipality,
  NitApiValidation,
  RemoteCustomer,
  TaxRetention,
} from '../../domain/models';
import {
  computeTaxDraftFromBalances,
  groupCertificatesByThirdParty,
} from '../../domain/rules';
import { CertificatesTab } from '../components/CertificatesTab';
import { CreateRetentionModal } from '../components/CreateRetentionModal';
import { NitValidatorTab } from '../components/NitValidatorTab';
import { RetentionsListTab } from '../components/RetentionsListTab';
import { TaxFormsDraftTab } from '../components/TaxFormsDraftTab';

export interface TaxRetentionsPageProps {
  nextRetentionCode: string;
  retentions: TaxRetention[];
  balances: AccountBalance[];
  daneMunicipalities: DaneMunicipality[];
  customers: RemoteCustomer[];
  busy: boolean;
  onRefresh: () => void;
  onCreateRetention: (payload: CreateRetentionInput) => Promise<void>;
  onValidateNitApi: (nit: string) => Promise<NitApiValidation>;
}

export const TaxRetentionsPage: React.FC<TaxRetentionsPageProps> = ({
  nextRetentionCode,
  retentions,
  balances,
  daneMunicipalities,
  customers,
  busy,
  onRefresh,
  onCreateRetention,
  onValidateNitApi,
}) => {
  const todayYM = new Date().toISOString().slice(0, 7);
  const [subTab, setSubTab] = useState<
    'retenciones' | 'formularios' | 'certificados' | 'validador_nit'
  >('retenciones');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const filteredRetentions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return retentions;
    return retentions.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.thirdPartyName.toLowerCase().includes(q) ||
        r.thirdPartyNit.toLowerCase().includes(q) ||
        r.conceptName.toLowerCase().includes(q) ||
        r.municipality.toLowerCase().includes(q) ||
        r.taxKind.toLowerCase().includes(q)
    );
  }, [retentions, search]);

  const totalRetefuente = useMemo(
    () =>
      retentions
        .filter((r) => r.taxKind === 'RETEFUENTE')
        .reduce((acc, r) => acc + Number(r.retainedAmount || 0), 0),
    [retentions]
  );

  const totalReteica = useMemo(
    () =>
      retentions
        .filter((r) => r.taxKind === 'RETEICA')
        .reduce((acc, r) => acc + Number(r.retainedAmount || 0), 0),
    [retentions]
  );

  const taxDraft = useMemo(() => computeTaxDraftFromBalances(balances), [balances]);
  const certificatesByThirdParty = useMemo(
    () => groupCertificatesByThirdParty(retentions),
    [retentions]
  );

  const handleExportRetentionsCsv = () => {
    downloadCsvUtf8(
      'auxiliar_retenciones_tributarias.csv',
      [
        'Código',
        'Periodo',
        'Impuesto',
        'Concepto Exógena',
        'Descripción Concepto',
        'Tercero',
        'NIT',
        'DV',
        'Código DANE',
        'Municipio',
        'Base Gravable',
        'Tarifa %',
        'Valor Retenido',
        'Comprobante PUC',
      ],
      filteredRetentions.map((r) => [
        r.code,
        r.periodYm,
        r.taxKind,
        r.conceptCode,
        r.conceptName,
        r.thirdPartyName,
        r.thirdPartyNit,
        r.nitDv,
        r.daneCode,
        r.municipality,
        r.baseAmount,
        r.ratePct,
        r.retainedAmount,
        r.voucherCode || 'Manual',
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Impuestos, Retenciones y Certificados Tributarios"
        liveLabel="DIAN · Módulo 11"
        subtitle="Auxiliar de Retefuente y ReteICA con código DANE DIVIPOLA, borradores Form. 300 / 350, certificados anuales por tercero y validador NIT."
        pills={[
          { key: 'retenciones', label: '🧾 Retenciones Practicadas', count: retentions.length },
          { key: 'formularios', label: '🏛️ Borrador Form. 300 / 350' },
          {
            key: 'certificados',
            label: '📜 Certificados por Tercero',
            count: certificatesByThirdParty.length,
          },
          { key: 'validador_nit', label: '🔢 Validador NIT Módulo 11' },
        ]}
        activePill={subTab}
        onPillChange={(k) =>
          setSubTab(k as 'retenciones' | 'formularios' | 'certificados' | 'validador_nit')
        }
        primaryActionLabel="+ Registrar Retención"
        onPrimaryAction={() => setModalOpen(true)}
        extraActions={
          <>
            <button type="button" className="pk-btn pk-btn-outline" onClick={handleExportRetentionsCsv}>
              📥 Exportar CSV
            </button>
            <button type="button" className="pk-btn pk-btn-outline" onClick={onRefresh}>
              ↻ Actualizar
            </button>
          </>
        }
      />

      <PkKpiRow
        items={[
          {
            label: 'Retefuente Practicada (Auxiliar)',
            value: formatCop(totalRetefuente),
            color: 'var(--pk-primary)',
          },
          {
            label: 'ReteICA Municipal Practicado',
            value: formatCop(totalReteica),
            color: 'var(--pk-amber)',
          },
          {
            label: 'Saldo IVA Neto (Form. 300 PUC)',
            value:
              taxDraft.ivaSaldoPagar > 0
                ? `${formatCop(taxDraft.ivaSaldoPagar)} a pagar`
                : `${formatCop(taxDraft.ivaSaldoFavor)} a favor`,
            color: taxDraft.ivaSaldoPagar > 0 ? 'var(--pk-rose)' : 'var(--pk-emerald)',
          },
          {
            label: 'Terceros con Certificado',
            value: String(certificatesByThirdParty.length),
            color: '#0f172a',
          },
        ]}
      />

      {subTab === 'retenciones' && (
        <RetentionsListTab
          nextRetentionCode={nextRetentionCode}
          retentions={filteredRetentions}
          search={search}
          onSearchChange={setSearch}
        />
      )}

      {subTab === 'formularios' && <TaxFormsDraftTab todayYM={todayYM} taxDraft={taxDraft} />}

      {subTab === 'certificados' && (
        <CertificatesTab todayYM={todayYM} certificates={certificatesByThirdParty} />
      )}

      {subTab === 'validador_nit' && (
        <NitValidatorTab busy={busy} onValidateNitApi={onValidateNitApi} />
      )}

      <CreateRetentionModal
        open={modalOpen}
        todayYM={todayYM}
        nextRetentionCode={nextRetentionCode}
        daneMunicipalities={daneMunicipalities}
        customers={customers}
        busy={busy}
        onClose={() => setModalOpen(false)}
        onSubmit={onCreateRetention}
      />
    </div>
  );
};
