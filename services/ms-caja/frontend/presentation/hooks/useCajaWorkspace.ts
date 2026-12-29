import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  useLicensing,
  useNavigation,
  useToast,
  useAsyncAction,
  downloadCsvUtf8,
} from '@platform/ui-sdk';
import {
  EMPTY_CAJA_SUMMARY,
  EMPTY_POS_FEED,
  INITIAL_BANK_DRAFT,
  INITIAL_EXPENSE_DRAFT,
  INITIAL_INCOME_DRAFT,
  type BankMovementFormDraft,
  type CajaSummary,
  type DisplayMode,
  type Expense,
  type ExpenseFormDraft,
  type IncomeFormDraft,
  type PosFeedData,
  type TreasuryStudioMode,
} from '../../domain/models';
import type { CajaRepository } from '../../domain/ports';
import {
  buildArqueoCsvRows,
  buildBancosCsvRows,
  combineBankAndDigitalMovements,
  combineTurnIncomes,
  computeCajaMetrics,
  filterBankMovements,
  filterExpenses,
  filterIncomes,
  filterVaultBankMovements,
  resolveActiveCajaTab,
  resolvePreferredTreasuryMode,
} from '../../domain/rules';
import {
  annulExpenseAction,
  loadCajaWorkspace,
  registerBankMovementAction,
  registerExpenseAction,
  registerIncomeAction,
} from '../../application/actions';

export function useCajaWorkspace(repository: CajaRepository) {
  const { hasService, hasModule } = useLicensing();
  const { activeModuleKey, incomingPayload, clearIncomingPayload } = useNavigation();
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();

  const [cajaDisplayMode, setCajaDisplayMode] = useState<DisplayMode>('board');
  const [cajaPill, setCajaPill] = useState<string>('ALL');
  const [bankDisplayMode, setBankDisplayMode] = useState<DisplayMode>('board');
  const [bankPill, setBankPill] = useState<string>('ALL');

  const [treasuryStudioOpen, setTreasuryStudioOpen] = useState(false);
  const [treasuryMode, setTreasuryMode] = useState<TreasuryStudioMode>('INGRESO');

  const [cajaSearch, setCajaSearch] = useState('');
  const [bankSearch, setBankSearch] = useState('');
  const [bankTypeFilter, setBankTypeFilter] = useState('');

  const [summary, setSummary] = useState<CajaSummary>(EMPTY_CAJA_SUMMARY);
  const [posFeed, setPosFeed] = useState<PosFeedData>(EMPTY_POS_FEED);

  const [incomeDraft, setIncomeDraft] = useState<IncomeFormDraft>(INITIAL_INCOME_DRAFT);
  const [expenseDraft, setExpenseDraft] = useState<ExpenseFormDraft>(INITIAL_EXPENSE_DRAFT);
  const [bankDraft, setBankDraft] = useState<BankMovementFormDraft>(INITIAL_BANK_DRAFT);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);

  const currentTab = resolveActiveCajaTab(activeModuleKey, hasModule);

  const openTreasuryStudio = useCallback(
    (preferred: TreasuryStudioMode) => {
      setTreasuryMode(resolvePreferredTreasuryMode(preferred, hasModule));
      setTreasuryStudioOpen(true);
    },
    [hasModule]
  );

  const reload = useCallback(async () => {
    const snapshot = await loadCajaWorkspace(repository, hasService('ms-facturacion'));
    if (snapshot.summary) {
      setSummary(snapshot.summary);
    }
    setPosFeed(snapshot.posFeed);
  }, [repository, hasService]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (!incomingPayload) return;
    if (typeof incomingPayload.concept === 'string' && incomingPayload.concept) {
      const conceptText = incomingPayload.concept;
      setBankDraft((prev) => ({ ...prev, concept: conceptText }));
      setExpenseDraft((prev) => ({ ...prev, description: conceptText }));
    }
    if (incomingPayload.amount !== undefined && incomingPayload.amount !== null) {
      const strAmt = String(incomingPayload.amount);
      setBankDraft((prev) => ({ ...prev, amount: strAmt, movementType: 'Egreso' }));
      setExpenseDraft((prev) => ({ ...prev, amount: strAmt }));
    }
    if (typeof incomingPayload.reference === 'string' && incomingPayload.reference) {
      const refText = incomingPayload.reference;
      setBankDraft((prev) => ({ ...prev, reference: refText }));
    }
    openTreasuryStudio(currentTab === 'bancos_tesoreria' ? 'BANCO' : 'EGRESO');
    clearIncomingPayload();
  }, [incomingPayload, currentTab, clearIncomingPayload, openTreasuryStudio]);

  const metrics = useMemo(() => computeCajaMetrics(summary, posFeed), [summary, posFeed]);

  const allTurnIncomes = useMemo(
    () => combineTurnIncomes(posFeed.posIncomes, summary.incomes),
    [posFeed.posIncomes, summary.incomes]
  );

  const allBankAndDigitalMovements = useMemo(
    () => combineBankAndDigitalMovements(posFeed.posIncomes, summary.bankMovements),
    [posFeed.posIncomes, summary.bankMovements]
  );

  const filteredExpenses = useMemo(
    () => filterExpenses(summary.expenses, cajaPill, cajaSearch),
    [summary.expenses, cajaPill, cajaSearch]
  );

  const filteredIncomes = useMemo(
    () => filterIncomes(allTurnIncomes, cajaPill, cajaSearch),
    [allTurnIncomes, cajaPill, cajaSearch]
  );

  const filteredCashDrawerIncomes = useMemo(
    () => filteredIncomes.filter((inc) => !inc.isDigitalPos),
    [filteredIncomes]
  );

  const filteredDigitalPosIncomes = useMemo(
    () => filteredIncomes.filter((inc) => inc.isDigitalPos),
    [filteredIncomes]
  );

  const filteredVaultBankMovements = useMemo(
    () => filterVaultBankMovements(summary.bankMovements, cajaPill, cajaSearch),
    [summary.bankMovements, cajaPill, cajaSearch]
  );

  const filteredBankMovements = useMemo(
    () => filterBankMovements(allBankAndDigitalMovements, bankPill, bankTypeFilter, bankSearch),
    [allBankAndDigitalMovements, bankPill, bankTypeFilter, bankSearch]
  );

  const submitTreasuryStudio = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();

      if (treasuryMode === 'INGRESO') {
        void run(async () => {
          const res = await registerIncomeAction(repository, incomeDraft);
          if (!res.ok) {
            toast(res.error);
            return;
          }
          toast('Recibo de ingreso registrado en bóveda de caja');
          setIncomeDraft((prev) => ({ ...prev, description: '', amount: '' }));
          setTreasuryStudioOpen(false);
          await reload();
        });
        return;
      }

      if (treasuryMode === 'EGRESO') {
        void run(async () => {
          const res = await registerExpenseAction(repository, expenseDraft);
          if (!res.ok) {
            toast(res.error);
            return;
          }
          toast('Comprobante de egreso registrado en caja');
          setExpenseDraft((prev) => ({ ...prev, description: '', amount: '' }));
          setTreasuryStudioOpen(false);
          await reload();
        });
        return;
      }

      void run(async () => {
        const res = await registerBankMovementAction(repository, bankDraft);
        if (!res.ok) {
          toast(res.error);
          return;
        }
        toast('Movimiento bancario conciliado correctamente');
        setBankDraft((prev) => ({ ...prev, reference: '', concept: '', amount: '' }));
        setTreasuryStudioOpen(false);
        await reload();
      });
    },
    [treasuryMode, repository, incomeDraft, expenseDraft, bankDraft, run, toast, reload]
  );

  const confirmDeleteExpense = useCallback(() => {
    if (!expenseToDelete) return;
    const target = expenseToDelete;
    void run(async () => {
      await annulExpenseAction(repository, target.id);
      toast(`Comprobante de egreso ${target.id} anulado`);
      setExpenseToDelete(null);
      await reload();
    });
  }, [expenseToDelete, repository, run, toast, reload]);

  const exportArqueoCsv = useCallback(() => {
    downloadCsvUtf8(
      `arqueo_caja_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Tipo', 'Consecutivo', 'Fecha', 'Categoría', 'Concepto', 'Medio / Origen', 'Responsable', 'Monto'],
      buildArqueoCsvRows(allTurnIncomes, summary.expenses)
    );
  }, [allTurnIncomes, summary.expenses]);

  const exportBancosCsv = useCallback(() => {
    downloadCsvUtf8(
      `conciliacion_bancos_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Código', 'Fecha', 'Cuenta', 'Tipo', 'Referencia', 'Concepto', 'Monto'],
      buildBancosCsvRows(allBankAndDigitalMovements)
    );
  }, [allBankAndDigitalMovements]);

  return {
    busy,
    hasModule,
    currentTab,
    summary,
    posFeed,
    metrics,
    allTurnIncomes,
    allBankAndDigitalMovements,
    cajaDisplayMode,
    setCajaDisplayMode,
    cajaPill,
    setCajaPill,
    cajaSearch,
    setCajaSearch,
    filteredIncomes,
    filteredExpenses,
    filteredCashDrawerIncomes,
    filteredDigitalPosIncomes,
    filteredVaultBankMovements,
    bankDisplayMode,
    setBankDisplayMode,
    bankPill,
    setBankPill,
    bankSearch,
    setBankSearch,
    bankTypeFilter,
    setBankTypeFilter,
    filteredBankMovements,
    treasuryStudioOpen,
    setTreasuryStudioOpen,
    treasuryMode,
    setTreasuryMode,
    openTreasuryStudio,
    incomeDraft,
    setIncomeDraft,
    expenseDraft,
    setExpenseDraft,
    bankDraft,
    setBankDraft,
    submitTreasuryStudio,
    expenseToDelete,
    setExpenseToDelete,
    confirmDeleteExpense,
    exportArqueoCsv,
    exportBancosCsv,
  };
}
