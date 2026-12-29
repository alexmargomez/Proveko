import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAsyncAction, useLicensing, useNavigation, useToast } from '@platform/ui-sdk';
import { createContabilidadActions } from '../../application/actions';
import {
  EMPTY_SNAPSHOT,
  VALID_ACCOUNTING_MODULES,
  type AccountingModuleKey,
  type ContabilidadSnapshot,
  type CreateRetentionInput,
  type CreateVoucherInput,
  type PucAccount,
  type RemoteCustomer,
  type RemoteEmployee,
  type RstSimulationInput,
  type RstSimulationResult,
  type SanctionCalcInput,
  type SanctionCalcResult,
  type SaveWorkingPaperInput,
  type UgppAuditInput,
  type UgppAuditResult,
} from '../../domain/models';
import type { ContabilidadRepository } from '../../domain/ports';

export function useContabilidadWorkspace(repository: ContabilidadRepository) {
  const { activeModuleKey, setActiveModuleKey } = useNavigation();
  const { hasService, hasModule } = useLicensing();
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();

  const actions = useMemo(() => createContabilidadActions(repository), [repository]);

  const [snapshot, setSnapshot] = useState<ContabilidadSnapshot>(EMPTY_SNAPSHOT);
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
      const { snapshot: nextSnap, lookups } = await actions.loadWorkspace(hasClientes || hasNomina);
      setSnapshot(nextSnap);
      setCustomers(hasClientes ? lookups.customers : []);
      setEmployees(hasNomina ? lookups.employees : []);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No fue posible cargar la estación contable');
    }
  }, [actions, hasClientes, hasNomina, toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleCreateAccount = async (code: string, name: string, category: string) => {
    await run(async () => {
      try {
        const account = await actions.createPucAccount({ code, name, category });
        toast(`Subcuenta PUC ${account.code} registrada en el catálogo`);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Error registrando subcuenta PUC');
        throw err;
      }
    });
  };

  const handleCreateVoucher = async (payload: CreateVoucherInput) => {
    await run(async () => {
      try {
        const voucher = await actions.createVoucher(payload);
        toast(`Comprobante ${voucher.code} mayorizado en partida doble`);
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
        await actions.closePeriod(periodYm, notes);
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
        await actions.reopenPeriod(periodYm);
        toast(`Periodo contable ${periodYm} reabierto para ajustes`);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible reabrir el periodo contable');
      }
    });
  };

  const handleCreateRetention = async (payload: CreateRetentionInput) => {
    await run(async () => {
      try {
        const retention = await actions.createRetention(payload);
        toast(
          retention.voucherCode
            ? `Retención ${retention.code} registrada y causada en ${retention.voucherCode}`
            : `Retención ${retention.code} registrada en auxiliar tributario`
        );
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Error registrando retención tributaria');
        throw err;
      }
    });
  };

  const handleValidateNitApi = async (nit: string) => actions.validateNit(nit);

  const handleRunUgppAudit = async (payload: UgppAuditInput): Promise<UgppAuditResult> => {
    try {
      const result = await actions.runUgppAudit(payload);
      toast('Auditoría forense UGPP ejecutada conforme a Ley 1393 Art. 30');
      return result;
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
        const voucher = await actions.postSuggestedPayrollVoucher(result, accounts);
        toast(`Nómina causada en PUC con comprobante ${voucher.code}`);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No fue posible causar la nómina en el PUC');
      }
    });
  };

  const handleSimulateRst = async (payload: RstSimulationInput): Promise<RstSimulationResult> => {
    try {
      const result = await actions.simulateRst(payload);
      toast(`Comparativo calculado — Recomendación: ${result.recommendedRegime}`);
      return result;
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error simulando Régimen Simple vs Ordinario');
      throw err;
    }
  };

  const handleCalculateSanction = async (
    payload: SanctionCalcInput
  ): Promise<SanctionCalcResult> => {
    try {
      const result = await actions.calculateSanction(payload);
      toast('Sanción tributaria liquidada conforme a Art. 640–644 E.T.');
      return result;
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Error liquidando sanción tributaria');
      throw err;
    }
  };

  const handleSaveWorkingPaper = async (payload: SaveWorkingPaperInput) => {
    await run(async () => {
      try {
        const wp = await actions.saveWorkingPaper(payload);
        toast(`Papel de trabajo ${wp.code} archivado en el expediente`);
        await reload();
      } catch (err) {
        toast(err instanceof Error ? err.message : 'Error archivando papel de trabajo');
      }
    });
  };

  return {
    currentModule,
    busy,
    snapshot,
    customers,
    employees,
    reload,
    handleCreateAccount,
    handleCreateVoucher,
    handleClosePeriod,
    handleReopenPeriod,
    handleCreateRetention,
    handleValidateNitApi,
    handleRunUgppAudit,
    handlePostSuggestedPayrollVoucher,
    handleSimulateRst,
    handleCalculateSanction,
    handleSaveWorkingPaper,
  };
}
