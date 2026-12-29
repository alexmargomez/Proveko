import { useState, useCallback } from 'react';
import type { Employee } from '../../domain/models';
import type { NominaRepository } from '../../domain/ports';
import { registerEmployeeAction } from '../../application/actions';

export interface UseEmployeeFormParams {
  readonly repository: NominaRepository;
  readonly run: <T>(fn: () => Promise<T>) => Promise<T | undefined>;
  readonly toast: (msg: string) => void;
  readonly reload: () => Promise<void>;
  readonly onCreated: (employee: Employee) => void;
}

export function useEmployeeForm({
  repository,
  run,
  toast,
  reload,
  onCreated,
}: UseEmployeeFormParams) {
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [empName, setEmpName] = useState('');
  const [empDoc, setEmpDoc] = useState('');
  const [empPosition, setEmpPosition] = useState('Asesor Comercial / Operativo');
  const [empSalary, setEmpSalary] = useState('1423500');
  const [empPhone, setEmpPhone] = useState('');

  const handleCreateEmployee = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void run(async () => {
        try {
          const outcome = await registerEmployeeAction(repository, {
            name: empName,
            docNumber: empDoc,
            position: empPosition,
            baseSalary: empSalary,
            phone: empPhone,
          });
          if (!outcome.ok) {
            toast(outcome.error);
            return;
          }
          const created = outcome.data;
          toast(`Colaborador ${created.code} registrado en nómina`);
          setEmpName('');
          setEmpDoc('');
          setEmpPhone('');
          setEmpModalOpen(false);
          await reload();
          if (created.id) {
            onCreated(created);
          }
        } catch (err) {
          toast(err instanceof Error ? err.message : 'No fue posible registrar el colaborador');
        }
      });
    },
    [repository, run, empName, empDoc, empPosition, empSalary, empPhone, toast, reload, onCreated]
  );

  return {
    empModalOpen,
    setEmpModalOpen,
    empName,
    setEmpName,
    empDoc,
    setEmpDoc,
    empPosition,
    setEmpPosition,
    empSalary,
    setEmpSalary,
    empPhone,
    setEmpPhone,
    handleCreateEmployee,
  };
}
