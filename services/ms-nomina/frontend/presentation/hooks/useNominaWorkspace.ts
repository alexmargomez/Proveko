import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useToast, useAsyncAction, downloadCsvUtf8 } from '@platform/ui-sdk';
import type { Employee, NominaDisplayMode, PayrollSettlement } from '../../domain/models';
import type { NominaRepository } from '../../domain/ports';
import {
  PAYROLL_CSV_HEADERS,
  buildDefaultPeriod,
  buildPayrollCsvRows,
  computeAutoDeductions,
  computeExtrasBonuses,
  computeHalfSalaryDefaults,
  computePayrollTotals,
  computeSpecialBonus,
  countPayrollsByEmployee,
  filterEmployees,
  filterPayrolls,
} from '../../domain/rules';
import { createPayrollAction, loadNominaWorkspace } from '../../application/actions';
import { useEmployeeForm } from './useEmployeeForm';

export function useNominaWorkspace(repository: NominaRepository) {
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();

  const [activePill, setActivePill] = useState<string>('payrolls');
  const [displayMode, setDisplayMode] = useState<NominaDisplayMode>('board');
  const [payrollStudioOpen, setPayrollStudioOpen] = useState(false);
  const [payrollModeType, setPayrollModeType] = useState<string>('ordinaria');

  const [searchQuery, setSearchQuery] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('');

  const [nextCode, setNextCode] = useState('NOM-301');
  const [nextEmployeeCode, setNextEmployeeCode] = useState('EMP-101');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrolls, setPayrolls] = useState<PayrollSettlement[]>([]);

  const [employeeId, setEmployeeId] = useState('');
  const employeeIdRef = useRef('');
  employeeIdRef.current = employeeId;

  const [period, setPeriod] = useState<string>(() => buildDefaultPeriod());
  const [baseSalary, setBaseSalary] = useState('1423500');
  const [bonuses, setBonuses] = useState('162000');
  const [deductions, setDeductions] = useState('113880');

  const [extraHoursCount, setExtraHoursCount] = useState('8');
  const [extraHourRate, setExtraHourRate] = useState('11500');
  const [commissionValue, setCommissionValue] = useState('180000');
  const [specialBonusAmount, setSpecialBonusAmount] = useState('350000');

  const applySalaryDefaults = useCallback((monthlyBase: number) => {
    const defaults = computeHalfSalaryDefaults(monthlyBase);
    setBaseSalary(defaults.baseSalary);
    setDeductions(defaults.deductions);
  }, []);

  const reload = useCallback(async () => {
    try {
      const data = await loadNominaWorkspace(repository);
      setNextCode(data.nextCode);
      setNextEmployeeCode(data.nextEmployeeCode);
      setEmployees(data.employees);
      setPayrolls(data.payrolls);

      const currentId = employeeIdRef.current;
      if (!currentId || !data.employees.some((e) => e.id === currentId)) {
        const first = data.employees[0];
        if (first) {
          setEmployeeId(first.id);
          applySalaryDefaults(first.baseSalary);
        } else {
          setEmployeeId('');
        }
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No fue posible cargar la información de nómina');
    }
  }, [repository, toast, applySalaryDefaults]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleEmployeeCreated = useCallback(
    (created: Employee) => {
      setEmployeeId(created.id);
      applySalaryDefaults(created.baseSalary);
    },
    [applySalaryDefaults]
  );

  const employeeForm = useEmployeeForm({
    repository,
    run,
    toast,
    reload,
    onCreated: handleEmployeeCreated,
  });

  const handleSelectPayrollMode = useCallback(
    (modeKey: string) => {
      setPayrollModeType(modeKey);
      if (modeKey === 'ordinaria') {
        setBonuses('100000');
      } else if (modeKey === 'extras_comisiones') {
        setBonuses(computeExtrasBonuses(extraHoursCount, extraHourRate, commissionValue));
      } else if (modeKey === 'bonificacion_especial') {
        setBonuses(computeSpecialBonus(specialBonusAmount));
      }
    },
    [extraHoursCount, extraHourRate, commissionValue, specialBonusAmount]
  );

  const syncExtrasCalculator = useCallback(
    (hoursStr: string, rateStr: string, commStr: string) => {
      setExtraHoursCount(hoursStr);
      setExtraHourRate(rateStr);
      setCommissionValue(commStr);
      setBonuses(computeExtrasBonuses(hoursStr, rateStr, commStr));
    },
    []
  );

  const handleSpecialBonusChange = useCallback((amountStr: string) => {
    setSpecialBonusAmount(amountStr);
    setBonuses(computeSpecialBonus(amountStr));
  }, []);

  const handleSelectEmployee = useCallback(
    (newId: string) => {
      setEmployeeId(newId);
      const found = employees.find((e) => e.id === newId);
      if (found && found.baseSalary > 0) {
        applySalaryDefaults(found.baseSalary);
      }
    },
    [employees, applySalaryDefaults]
  );

  const handleOpenStudioForEmployee = useCallback(
    (targetEmployeeId: string) => {
      handleSelectEmployee(targetEmployeeId);
      setPayrollStudioOpen(true);
    },
    [handleSelectEmployee]
  );

  const handleBaseSalaryChange = useCallback((val: string) => {
    setBaseSalary(val);
    const autoDed = computeAutoDeductions(val);
    if (autoDed !== null) {
      setDeductions(autoDed);
    }
  }, []);

  const handleCreatePayroll = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void run(async () => {
        try {
          const outcome = await createPayrollAction(repository, {
            employeeId,
            period,
            baseSalary,
            bonuses,
            deductions,
          });
          if (!outcome.ok) {
            toast(outcome.error);
            return;
          }
          toast('Liquidación de nómina generada exitosamente');
          await reload();
          setPayrollStudioOpen(false);
          setActivePill('payrolls');
        } catch (err) {
          toast(err instanceof Error ? err.message : 'Error liquidando periodo salarial');
        }
      });
    },
    [repository, run, employeeId, period, baseSalary, bonuses, deductions, toast, reload]
  );

  const handleExportCsv = useCallback(() => {
    downloadCsvUtf8('nomina_liquidaciones.csv', PAYROLL_CSV_HEADERS, buildPayrollCsvRows(payrolls));
  }, [payrolls]);

  const totals = useMemo(() => computePayrollTotals(payrolls), [payrolls]);
  const payrollCountsByEmployee = useMemo(() => countPayrollsByEmployee(payrolls), [payrolls]);
  const filteredPayrolls = useMemo(
    () => filterPayrolls(payrolls, searchQuery, employeeFilter),
    [payrolls, searchQuery, employeeFilter]
  );
  const filteredEmployees = useMemo(
    () => filterEmployees(employees, searchQuery),
    [employees, searchQuery]
  );

  const previewBase = Number(baseSalary || 0);
  const previewBonuses = Number(bonuses || 0);
  const previewDeductions = Number(deductions || 0);
  const previewNet = previewBase + previewBonuses - previewDeductions;

  return {
    busy,
    activePill,
    setActivePill,
    displayMode,
    setDisplayMode,
    payrollStudioOpen,
    setPayrollStudioOpen,
    payrollModeType,
    searchQuery,
    setSearchQuery,
    employeeFilter,
    setEmployeeFilter,
    nextCode,
    nextEmployeeCode,
    employees,
    payrolls,
    totals,
    payrollCountsByEmployee,
    filteredPayrolls,
    filteredEmployees,
    employeeId,
    period,
    setPeriod,
    baseSalary,
    bonuses,
    setBonuses,
    deductions,
    setDeductions,
    extraHoursCount,
    extraHourRate,
    commissionValue,
    specialBonusAmount,
    previewBase,
    previewBonuses,
    previewDeductions,
    previewNet,
    ...employeeForm,
    handleSelectPayrollMode,
    syncExtrasCalculator,
    handleSpecialBonusChange,
    handleSelectEmployee,
    handleOpenStudioForEmployee,
    handleBaseSalaryChange,
    handleCreatePayroll,
    handleExportCsv,
  };
}
