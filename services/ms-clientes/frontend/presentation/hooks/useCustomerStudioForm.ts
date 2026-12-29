import { useCallback, useEffect, useState } from 'react';
import {
  TAX_REGIME_OPTIONS,
  type Contract,
  type CustomerProfileType,
  type Tariff,
} from '../../domain/models';

export function useCustomerStudioForm(contracts: readonly Contract[], tariffs: readonly Tariff[]) {
  const [open, setOpen] = useState(false);
  const [profileType, setProfileType] = useState<CustomerProfileType>('JURIDICA');
  const [taxRegime, setTaxRegime] = useState(TAX_REGIME_OPTIONS[0].value);
  const [city, setCity] = useState('Bogotá D.C.');
  const [name, setName] = useState('');
  const [nit, setNit] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [contractId, setContractId] = useState('');
  const [tariffId, setTariffId] = useState('');
  const [creditLimit, setCreditLimit] = useState('0');

  useEffect(() => {
    if (tariffs.length > 0) {
      setTariffId((prev) => prev || tariffs[0].id);
    }
  }, [tariffs]);

  const handleProfileTypeChange = useCallback(
    (nextKey: string) => {
      const key = nextKey as CustomerProfileType;
      setProfileType(key);
      if (key === 'NATURAL') {
        setContractId('');
        setCreditLimit('0');
        setTaxRegime('No Responsable de IVA');
      } else if (key === 'CORPORATIVA_CUPO') {
        if (!contractId && contracts.length > 0) {
          const firstCnt = contracts[0];
          setContractId(firstCnt.id);
          if (firstCnt.tariffId) setTariffId(firstCnt.tariffId);
        }
        if (Number(creditLimit) <= 0) {
          setCreditLimit('10000000');
        }
        setTaxRegime(TAX_REGIME_OPTIONS[0].value);
      } else {
        setTaxRegime(TAX_REGIME_OPTIONS[0].value);
      }
    },
    [contractId, contracts, creditLimit]
  );

  const handleSelectContract = useCallback(
    (selectedId: string) => {
      setContractId(selectedId);
      if (selectedId) {
        const found = contracts.find((c) => c.id === selectedId);
        if (found && found.tariffId) {
          setTariffId(found.tariffId);
        }
      }
    },
    [contracts]
  );

  const resetAfterCreate = useCallback(() => {
    setName('');
    setNit('');
    setPhone('');
    setEmail('');
    setAddress('');
    setCreditLimit('0');
    setOpen(false);
  }, []);

  return {
    open,
    setOpen,
    profileType,
    taxRegime,
    setTaxRegime,
    city,
    setCity,
    name,
    setName,
    nit,
    setNit,
    phone,
    setPhone,
    email,
    setEmail,
    address,
    setAddress,
    contractId,
    setContractId,
    tariffId,
    setTariffId,
    creditLimit,
    setCreditLimit,
    handleProfileTypeChange,
    handleSelectContract,
    resetAfterCreate,
  };
}

export type CustomerStudioFormState = ReturnType<typeof useCustomerStudioForm>;
