import { useCallback, useEffect, useState } from 'react';
import type { ContractStudioType, Customer, Receivable, Tariff } from '../../domain/models';

export function useContractModalsState(tariffs: readonly Tariff[]) {
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioType, setStudioType] = useState<ContractStudioType>('CORPORATIVO');

  const [contractName, setContractName] = useState('');
  const [contractNit, setContractNit] = useState('');
  const [contractTariffId, setContractTariffId] = useState('');
  const [contractCeiling, setContractCeiling] = useState('15000000');

  const [tariffName, setTariffName] = useState('');
  const [tariffDiscount, setTariffDiscount] = useState('5');

  const [showContractModal, setShowContractModal] = useState(false);
  const [modalContractName, setModalContractName] = useState('');
  const [modalContractNit, setModalContractNit] = useState('');
  const [modalContractTariffId, setModalContractTariffId] = useState('');
  const [modalContractCeiling, setModalContractCeiling] = useState('15000000');

  const [showTariffModal, setShowTariffModal] = useState(false);
  const [modalTariffName, setModalTariffName] = useState('');
  const [modalTariffDiscount, setModalTariffDiscount] = useState('5');

  const [abonoTarget, setAbonoTarget] = useState<Receivable | null>(null);
  const [abonoAmount, setAbonoAmount] = useState('');
  const [abonoMethod, setAbonoMethod] = useState('Transferencia Bancaria');
  const [abonoNote, setAbonoNote] = useState('');

  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  useEffect(() => {
    if (tariffs.length > 0) {
      setContractTariffId((prev) => prev || tariffs[0].id);
      setModalContractTariffId((prev) => prev || tariffs[0].id);
    }
  }, [tariffs]);

  const openContractStudio = useCallback((type: ContractStudioType) => {
    setStudioType(type);
    setStudioOpen(true);
  }, []);

  const openAbonoModal = useCallback((inv: Receivable) => {
    setAbonoTarget(inv);
    setAbonoAmount(String(inv.pendingBalance));
    setAbonoMethod('Transferencia Bancaria');
    setAbonoNote('');
  }, []);

  return {
    studioOpen,
    setStudioOpen,
    studioType,
    setStudioType,
    openContractStudio,
    contractName,
    setContractName,
    contractNit,
    setContractNit,
    contractTariffId,
    setContractTariffId,
    contractCeiling,
    setContractCeiling,
    tariffName,
    setTariffName,
    tariffDiscount,
    setTariffDiscount,
    showContractModal,
    setShowContractModal,
    modalContractName,
    setModalContractName,
    modalContractNit,
    setModalContractNit,
    modalContractTariffId,
    setModalContractTariffId,
    modalContractCeiling,
    setModalContractCeiling,
    showTariffModal,
    setShowTariffModal,
    modalTariffName,
    setModalTariffName,
    modalTariffDiscount,
    setModalTariffDiscount,
    abonoTarget,
    setAbonoTarget,
    abonoAmount,
    setAbonoAmount,
    abonoMethod,
    setAbonoMethod,
    abonoNote,
    setAbonoNote,
    openAbonoModal,
    customerToDelete,
    setCustomerToDelete,
  };
}

export type ContractModalsState = ReturnType<typeof useContractModalsState>;
