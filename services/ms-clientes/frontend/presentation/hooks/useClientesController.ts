import type React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useLicensing, useNavigation, useToast } from '@platform/ui-sdk';
import type { ClientesActions } from '../../application/actions';
import type { Customer } from '../../domain/models';
import {
  composeCustomerAddress,
  computePortfolioSummary,
  findCustomerPendingReceivable,
  resolveEffectiveModule,
} from '../../domain/rules';
import { useClientesData } from './useClientesData';
import { useContractModalsState } from './useContractModalsState';
import { useCustomerStudioForm } from './useCustomerStudioForm';

export function useClientesController(actions: ClientesActions) {
  const { hasService, hasModule, hasFeature } = useLicensing();
  const { activeModuleKey, navigateTo, incomingPayload, clearIncomingPayload } = useNavigation();
  const { toast } = useToast();

  const { data, busy, run, reload } = useClientesData(actions);
  const customerForm = useCustomerStudioForm(data.contracts, data.tariffs);
  const modals = useContractModalsState(data.tariffs);
  const [receivableSearch, setReceivableSearch] = useState('');

  const effectiveModule = useMemo(
    () => resolveEffectiveModule(activeModuleKey, hasModule),
    [activeModuleKey, hasModule]
  );

  const summary = useMemo(() => computePortfolioSummary(data), [data]);

  useEffect(() => {
    if (!incomingPayload) return;
    if (typeof incomingPayload.customerName === 'string' && incomingPayload.customerName) {
      customerForm.setName(incomingPayload.customerName);
    }
    if (typeof incomingPayload.customerNit === 'string' && incomingPayload.customerNit) {
      customerForm.setNit(incomingPayload.customerNit);
    }
    if (effectiveModule === 'contratos_convenios') {
      modals.openContractStudio('CORPORATIVO');
    } else if (effectiveModule === 'directorio_clientes') {
      customerForm.setOpen(true);
    }
    clearIncomingPayload();
  }, [
    incomingPayload,
    effectiveModule,
    clearIncomingPayload,
    customerForm.setName,
    customerForm.setNit,
    customerForm.setOpen,
    modals.openContractStudio,
  ]);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerForm.name.trim() || !customerForm.nit.trim()) {
      toast('Completa el documento tributario y el nombre o razón social del cliente');
      return;
    }
    await run(async () => {
      const allowCredit =
        customerForm.profileType !== 'NATURAL' && hasFeature('cartera_cxc', 'cupo_credito_control');
      const limit = allowCredit ? Number(customerForm.creditLimit || 0) : 0;

      await actions.createCustomer({
        name: customerForm.name,
        nit: customerForm.nit,
        phone: customerForm.phone,
        email: customerForm.email,
        address: composeCustomerAddress(customerForm.address, customerForm.city),
        contractId: customerForm.profileType === 'NATURAL' ? '' : customerForm.contractId,
        tariffId: customerForm.tariffId,
        creditLimit: limit,
      });
      toast('Cliente registrado en el directorio maestro 360°');
      customerForm.resetAfterCreate();
      await reload();
    });
  };

  const handleConfirmDeleteCustomer = async () => {
    if (!modals.customerToDelete) return;
    const target = modals.customerToDelete;
    await run(async () => {
      await actions.deleteCustomer(target.id);
      toast(`Cliente ${target.code} eliminado del directorio`);
      modals.setCustomerToDelete(null);
      await reload();
    });
  };

  const handleBillCustomer = (c: Customer) => {
    if (!hasService('ms-facturacion')) {
      toast('El servicio de Facturación y Punto de Venta no está activo en la suscripción');
      return;
    }
    navigateTo('ms-facturacion', 'pos_mostrador', {
      customerId: c.id,
      customerName: c.name,
    });
  };

  const handleQuickDebtAction = (c: Customer) => {
    const match = findCustomerPendingReceivable(data.pendingInvoices, c);
    if (match) {
      modals.openAbonoModal(match);
      return;
    }
    if (hasModule('cartera_cxc')) {
      setReceivableSearch(c.nit || c.name);
      navigateTo('ms-clientes', 'cartera_cxc', { customerId: c.id, customerName: c.name });
      return;
    }
    toast('No se encontraron facturas abiertas vinculadas para aplicar abono directo');
  };

  const handleSubmitAbono = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modals.abonoTarget) return;
    const target = modals.abonoTarget;
    await run(async () => {
      await actions.registerAbono(target.invoiceId, {
        amount: Number(modals.abonoAmount || 0),
        method: modals.abonoMethod,
        note: modals.abonoNote,
      });
      toast(`Abono registrado sobre factura ${target.invoiceNumber}`);
      modals.setAbonoTarget(null);
      await reload();
    });
  };

  const handleSubmitContractStudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (modals.studioType === 'TARIFARIO') {
      if (!modals.tariffName.trim()) {
        toast('Indica el nombre comercial de la tarifa');
        return;
      }
      await run(async () => {
        await actions.createTariff({
          name: modals.tariffName,
          discountPct: Number(modals.tariffDiscount || 0),
        });
        toast('Tarifa comercial registrada');
        modals.setTariffName('');
        modals.setTariffDiscount('5');
        modals.setStudioOpen(false);
        await reload();
      });
      return;
    }

    if (!modals.contractName.trim()) {
      toast('Indica el nombre del convenio o contrato comercial');
      return;
    }
    await run(async () => {
      await actions.createContract({
        name: modals.contractName,
        entityNit: modals.contractNit,
        tariffId: modals.contractTariffId,
        budgetCeiling: Number(modals.contractCeiling || 0),
      });
      toast('Convenio comercial registrado');
      modals.setContractName('');
      modals.setContractNit('');
      modals.setStudioOpen(false);
      await reload();
    });
  };

  const handleCreateContractFromModal = async (e: React.FormEvent) => {
    e.preventDefault();
    await run(async () => {
      const created = await actions.createContract({
        name: modals.modalContractName,
        entityNit: modals.modalContractNit,
        tariffId: modals.modalContractTariffId,
        budgetCeiling: Number(modals.modalContractCeiling || 0),
      });
      toast(`Convenio ${created.code} creado y seleccionado`);
      modals.setModalContractName('');
      modals.setModalContractNit('');
      modals.setShowContractModal(false);
      await reload();
      customerForm.setContractId(created.id);
      if (created.tariffId) {
        customerForm.setTariffId(created.tariffId);
      }
    });
  };

  const handleCreateTariffFromModal = async (e: React.FormEvent) => {
    e.preventDefault();
    await run(async () => {
      const created = await actions.createTariff({
        name: modals.modalTariffName,
        discountPct: Number(modals.modalTariffDiscount || 0),
      });
      toast(`Tarifa ${created.code} creada y seleccionada`);
      modals.setModalTariffName('');
      modals.setModalTariffDiscount('5');
      modals.setShowTariffModal(false);
      await reload();
      customerForm.setTariffId(created.id);
      modals.setContractTariffId(created.id);
      modals.setModalContractTariffId(created.id);
    });
  };

  return {
    data,
    busy,
    effectiveModule,
    summary,
    customerForm,
    modals,
    receivableSearch,
    setReceivableSearch,
    canBill: hasService('ms-facturacion'),
    canCreateContractOrTariff: hasModule('contratos_convenios'),
    handleCreateCustomer,
    handleConfirmDeleteCustomer,
    handleBillCustomer,
    handleQuickDebtAction,
    handleSubmitAbono,
    handleSubmitContractStudio,
    handleCreateContractFromModal,
    handleCreateTariffFromModal,
  };
}
