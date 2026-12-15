import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ModuleGate, useAsyncAction, usePlatform } from '@platform/ui-sdk';
import {
  AccountBalance,
  AccountingModuleKey,
  AccountingVoucher,
  ClosedPeriod,
  ContabilidadAllResponse,
  DaneMunicipality,
  ExogenaPackageDraft,
  FinancialStatementsSummary,
  PucAccount,
  RemoteCustomer,
  RemoteEmployee,
  RstSimulationResult,
  SanctionCalcResult,
  TaxRetention,
  UgppAuditResult,
  VALID_ACCOUNTING_MODULES,
  WorkingPaper,
} from './contabilidadTypes';
import { FinancialStatementsSection, PucAndVouchersSection } from './PucAndFinancialsViews';
import {
  ExogenaAndUgppSection,
  TaxPlanningAndSanctionsSection,
  TaxesAndRetentionsSection,
} from './TaxesAndForensicViews';

const EMPTY_FINANCIAL_SUMMARY: FinancialStatementsSummary = {
  totalAssets: 0,
  totalLiabilities: 0,
  totalEquity: 0,
  totalRevenue: 0,
  totalCosts: 0,
  grossProfit: 0,
  totalExpenses: 0,
  netIncome: 0,
  totalDebits: 0,
  totalCredits: 0,
  equityPlusLiabilitiesAndNet: 0,
  equationDifference: 0,
  trialBalanceSquared: true,
  patrimonialEquationBalanced: true,
};

const EMPTY_EXOGENA_DRAFT: ExogenaPackageDraft = {
  format1001: [],
  format1007: [],
  total1001Pagos: 0,
  total1001Ret: 0,
  total1007Ing: 0,
  alertsCount: 0,
};

export const ContabilidadView: React.FC = () => {
  const {
    activeModuleKey,
    setActiveModuleKey,
    apiGet,
    apiPost,
    apiDelete,
    toast,
    hasService,
    hasModule,
  } = usePlatform();
  const { busy, run } = useAsyncAction();

  const [nextVoucherCode, setNextVoucherCode] = useState('CMP-901');
  const [nextRetentionCode, setNextRetentionCode] = useState('RET-401');
  const [defaultUvt, setDefaultUvt] = useState(49799);
  const [defaultSmmlv, setDefaultSmmlv] = useState(1423500);

  const [pucAccounts, setPucAccounts] = useState<PucAccount[]>([]);
  const [vouchers, setVouchers] = useState<AccountingVoucher[]>([]);
  const [balances, setBalances] = useState<AccountBalance[]>([]);
  const [financialStatements, setFinancialStatements] =
    useState<FinancialStatementsSummary>(EMPTY_FINANCIAL_SUMMARY);
  const [retentions, setRetentions] = useState<TaxRetention[]>([]);
  const [workingPapers, setWorkingPapers] = useState<WorkingPaper[]>([]);
  const [closedPeriods, setClosedPeriods] = useState<ClosedPeriod[]>([]);
  const [exogenaDraft, setExogenaDraft] = useState<ExogenaPackageDraft>(EMPTY_EXOGENA_DRAFT);
  const [daneMunicipalities, setDaneMunicipalities] = useState<DaneMunicipality[]>([]);

  const [customers, setCustomers] = useState<RemoteCustomer[]>([]);
  const [employees, setEmployees] = useState<RemoteEmployee[]>([]);

  const hasClientes = hasService('ms-clientes');
  const hasNomina = hasService('ms-nomina');

  const currentModule: AccountingModuleKey = useMemo(() => {
    const candidate = activeModuleKey as AccountingModuleKey;
    if (VALID_ACCOUNTING_MODULES.includes(candidate) && hasModule(candidate)) {
      return candidate;
    }
    const firstActive = VALID_ACCOUNTING_MODULES.find((m) => hasModule(m));
    return firstActive || 'comprobantes_puc';
  }, [activeModuleKey, hasModule]);

  useEffect(() => {
    if (activeModuleKey !== currentModule && hasModule(currentModule)) {
      setActiveModuleKey(currentModule);
    }
  }, [activeModuleKey, currentModule, hasModule, setActiveModuleKey]);

  const reload = useCallback(async () => {
    try {
      const data = await apiGet<ContabilidadAllResponse>('/api/v1/contabilidad/all');
      setNextVoucherCode(data.nextVoucherCode || data.nextCode || 'CMP-901');
      setNextRetentionCode(data.nextRetentionCode || 'RET-401');
      if (data.defaultUvt && data.defaultUvt > 0) setDefaultUvt(data.defaultUvt);
      if (data.defaultSmmlv && data.defaultSmmlv > 0) setDefaultSmmlv(data.defaultSmmlv);
      setPucAccounts(data.pucAccounts || []);
      setVouchers(data.vouchers || []);
      setBalances(data.balances || []);
      setFinancialStatements(data.financialStatements || EMPTY_FINANCIAL_SUMMARY);
      setRetentions(data.retentions || []);
      setWorkingPapers(data.workingPapers || []);
      setClosedPeriods(data.closedPeriods || []);
      setExogenaDraft(data.exogenaDraft || EMPTY_EXOGENA_DRAFT);
      setDaneMunicipalities(data.daneMunicipalities || []);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No fue posible cargar la estación contable');
    }

    if (hasClientes) {
      try {
        const cliData = await apiGet<{ customers?: RemoteCustomer[] }>('/api/v1/clientes/all');
        setCustomers(cliData.customers || []);
      } catch {
        setCustomers([]);
      }
    }

    if (hasNomina) {
      try {
        const nomData = await apiGet<{ employees?: RemoteEmployee[] }>('/api/v1/nomina/all');
        setEmployees(nomData.employees || []);
      } catch {
        setEmployees([]);
      }
    }
  }, [apiGet, hasClientes, hasNomina, toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleCreateAccount = async (code: string, name: string, category: string) => {
    await run(async () => {
      try {
        const res = await apiPost<{ ok: boolean; pucAccount: PucAccount }>(
          '/api/v1/contabilidad/puc',
          { code, name, category }
        );
        toast(`Subcuenta PUC ${res.pucAccount.code} registrada en el catálogo`);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Error registrando subcuenta PUC');
        throw err;
      }
    });
  };

  const handleCreateVoucher = async (payload: Record<string, unknown>) => {
    await run(async () => {
      try {
        const res = await apiPost<{ ok: boolean; voucher: AccountingVoucher }>(
          '/api/v1/contabilidad/vouchers',
          payload
        );
        toast(`Comprobante ${res.voucher.code} mayorizado en partida doble`);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Error mayorizando comprobante contable');
        throw err;
      }
    });
  };

  const handleClosePeriod = async (periodYm: string, notes: string) => {
    await run(async () => {
      try {
        await apiPost('/api/v1/contabilidad/periods/close', { periodYm, notes });
        toast(`Periodo contable ${periodYm} cerrado y bloqueado contra modificaciones`);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible cerrar el periodo contable');
      }
    });
  };

  const handleReopenPeriod = async (periodYm: string) => {
    await run(async () => {
      try {
        await apiDelete(`/api/v1/contabilidad/periods/${encodeURIComponent(periodYm)}`);
        toast(`Periodo contable ${periodYm} reabierto para ajustes`);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible reabrir el periodo contable');
      }
    });
  };

  const handleCreateRetention = async (payload: {
    taxKind: string;
    conceptCode: string;
    conceptName: string;
    thirdPartyName: string;
    thirdPartyNit: string;
    daneCode: string;
    periodYm: string;
    baseAmount: number;
    ratePct: number;
    autoPostPuc: boolean;
  }) => {
    await run(async () => {
      try {
        const res = await apiPost<{ ok: boolean; retention: TaxRetention }>(
          '/api/v1/contabilidad/retentions',
          payload
        );
        toast(
          res.retention.voucherCode
            ? `Retención ${res.retention.code} registrada y causada en ${res.retention.voucherCode}`
            : `Retención ${res.retention.code} registrada en auxiliar tributario`
        );
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Error registrando retención tributaria');
        throw err;
      }
    });
  };

  const handleValidateNitApi = async (nit: string) => {
    const res = await apiGet<{
      ok: boolean;
      result: {
        rawInput: string;
        baseNit: string;
        computedDv: string;
        providedDv: string;
        formattedNit: string;
        valid: boolean;
        isGenericConsumer: boolean;
        message: string;
      };
    }>(`/api/v1/contabilidad/nit/validate?nit=${encodeURIComponent(nit)}`);
    return res.result;
  };

  const handleRunUgppAudit = async (payload: {
    periodYm: string;
    smmlv: number;
    applyArt114Exon: boolean;
    workingHoursLaw: number;
    employees: Array<{
      employeeName: string;
      docNumber: string;
      baseSalary: number;
      salaryExtras: number;
      nonSalaryPay: number;
    }>;
  }): Promise<UgppAuditResult> => {
    try {
      const res = await apiPost<{ ok: boolean; result: UgppAuditResult }>(
        '/api/v1/contabilidad/ugpp/audit',
        payload
      );
      toast('Auditoría forense UGPP ejecutada conforme a Ley 1393 Art. 30');
      return res.result;
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error ejecutando auditoría UGPP');
      throw err;
    }
  };

  const handlePostSuggestedPayrollVoucher = async (
    result: UgppAuditResult,
    accounts: PucAccount[]
  ) => {
    await run(async () => {
      try {
        const resolvedLines = result.suggestedVoucher.map((ln) => {
          const match = accounts.find((a) => a.id === ln.accountId || a.code === ln.accountId);
          return {
            accountId: match ? match.id : ln.accountId,
            thirdPartyName: 'Nómina General y PILA UGPP',
            thirdPartyNit: '222222222',
            costCenter: 'Administración',
            description: ln.description,
            debit: ln.debit,
            credit: ln.credit,
          };
        });
        const res = await apiPost<{ ok: boolean; voucher: AccountingVoucher }>(
          '/api/v1/contabilidad/vouchers',
          {
            voucherType: 'NOM',
            costCenter: 'Administración',
            periodYm: result.periodYm || new Date().toISOString().slice(0, 7),
            thirdPartyName: 'Nómina General y PILA UGPP',
            thirdPartyNit: '222222222',
            concept: `Causación nómina y seguridad social auditada UGPP (${result.employeesCount} colaboradores)`,
            lines: resolvedLines,
          }
        );
        toast(`Nómina causada en PUC con comprobante ${res.voucher.code}`);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible causar la nómina en el PUC');
      }
    });
  };

  const handleSimulateRst = async (payload: {
    activityGroup: string;
    annualGrossIncome: number;
    annualCostsAndExpenses: number;
    annualEmployerPension: number;
    icaRatePerMil: number;
    uvtValue: number;
  }): Promise<RstSimulationResult> => {
    try {
      const res = await apiPost<{ ok: boolean; result: RstSimulationResult }>(
        '/api/v1/contabilidad/tax-planning/rst',
        payload
      );
      toast(`Comparativo calculado — Recomendación: ${res.result.recommendedRegime}`);
      return res.result;
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error simulando Régimen Simple vs Ordinario');
      throw err;
    }
  };

  const handleCalculateSanction = async (payload: {
    sanctionType: string;
    taxAmountDue: number;
    grossIncomeFallback: number;
    monthsLate: number;
    art640Factor: number;
    uvtValue: number;
  }): Promise<SanctionCalcResult> => {
    try {
      const res = await apiPost<{ ok: boolean; result: SanctionCalcResult }>(
        '/api/v1/contabilidad/sanctions/calculate',
        payload
      );
      toast('Sanción tributaria liquidada conforme a Art. 640–644 E.T.');
      return res.result;
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error liquidando sanción tributaria');
      throw err;
    }
  };

  const handleSaveWorkingPaper = async (payload: {
    paperType: string;
    title: string;
    periodYm: string;
    thirdPartyNit: string;
    summaryValue: number;
    verdict: string;
    payload: Record<string, unknown>;
  }) => {
    await run(async () => {
      try {
        const res = await apiPost<{ ok: boolean; workingPaper: WorkingPaper }>(
          '/api/v1/contabilidad/working-papers',
          payload
        );
        toast(`Papel de trabajo ${res.workingPaper.code} archivado en el expediente`);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Error archivando papel de trabajo');
      }
    });
  };

  return (
    <ModuleGate module={currentModule}>
      {currentModule === 'comprobantes_puc' && (
        <PucAndVouchersSection
          nextVoucherCode={nextVoucherCode}
          accounts={pucAccounts}
          vouchers={vouchers}
          closedPeriods={closedPeriods}
          customers={customers}
          busy={busy}
          onRefresh={() => void reload()}
          onCreateAccount={handleCreateAccount}
          onCreateVoucher={handleCreateVoucher}
          onClosePeriod={handleClosePeriod}
          onReopenPeriod={handleReopenPeriod}
        />
      )}

      {currentModule === 'estados_financieros' && (
        <FinancialStatementsSection
          balances={balances}
          vouchers={vouchers}
          summary={financialStatements}
          onRefresh={() => void reload()}
        />
      )}

      {currentModule === 'impuestos_retenciones' && (
        <TaxesAndRetentionsSection
          nextRetentionCode={nextRetentionCode}
          retentions={retentions}
          balances={balances}
          daneMunicipalities={daneMunicipalities}
          customers={customers}
          busy={busy}
          onRefresh={() => void reload()}
          onCreateRetention={handleCreateRetention}
          onValidateNitApi={handleValidateNitApi}
        />
      )}

      {currentModule === 'exogena_ugpp' && (
        <ExogenaAndUgppSection
          exogenaDraft={exogenaDraft}
          defaultSmmlv={defaultSmmlv}
          employees={employees}
          accounts={pucAccounts}
          busy={busy}
          onRefresh={() => void reload()}
          onRunUgppAudit={handleRunUgppAudit}
          onPostSuggestedPayrollVoucher={handlePostSuggestedPayrollVoucher}
          onSaveWorkingPaper={handleSaveWorkingPaper}
        />
      )}

      {currentModule === 'planeacion_sanciones' && (
        <TaxPlanningAndSanctionsSection
          defaultUvt={defaultUvt}
          financialSummary={financialStatements}
          workingPapers={workingPapers}
          busy={busy}
          onSimulateRst={handleSimulateRst}
          onCalculateSanction={handleCalculateSanction}
          onSaveWorkingPaper={handleSaveWorkingPaper}
        />
      )}
    </ModuleGate>
  );
};

export default ContabilidadView;
