import { useEffect, useMemo, useState } from 'react';
import { useLicensing, useToast } from '@platform/ui-sdk';
import type {
  ComandaMenuOption,
  ComandaOrderOption,
  ContractOption,
  CustomerOption,
  InvoiceItemRecord,
  InvoiceStudioInitialDraft,
  InvoiceStudioSubmitPayload,
  InvoiceTypeKey,
  ProductOption,
  SaveModeKey,
  TariffOption,
  VehicleOption,
  WorkerOption,
} from '../../domain/models';
import {
  appendProductToCart,
  buildInvoiceSubmitPayload,
  buildInvoiceTypeOptions,
  computeInvoiceTotals,
  createEmptyStudioSnapshot,
  mapComandaOrderToInvoiceItems,
  patchCartItemAt,
  resolveDianStage,
  resolveInitialStudioSnapshot,
  type StudioFormSnapshot,
} from '../../domain/rules';

export type ItemDialogMode = 'PRODUCTO' | 'SERVICIO';

interface UseInvoiceStudioParams {
  open: boolean;
  initialState: InvoiceStudioInitialDraft | null;
  customers: CustomerOption[];
  contracts: ContractOption[];
  tariffs: TariffOption[];
  products: ProductOption[];
  vehicles: VehicleOption[];
  workers: WorkerOption[];
  comandaOrders: ComandaOrderOption[];
  comandaMenu: ComandaMenuOption[];
  onSubmit: (payload: InvoiceStudioSubmitPayload) => void;
}

export function useInvoiceStudioState({
  open,
  initialState,
  customers,
  contracts,
  tariffs,
  products,
  vehicles,
  workers,
  comandaOrders,
  comandaMenu,
  onSubmit,
}: UseInvoiceStudioParams) {
  const { hasService, hasModule, hasFeature } = useLicensing();
  const { toast } = useToast();

  const hasClientes = hasService('ms-clientes');
  const hasInventario = hasService('ms-inventario');
  const hasComandas = hasService('ms-comandas');
  const hasTallerModule = hasService('ms-taller') && hasModule('facturas_taller');
  const canCredit = hasFeature('', 'pagos_mixtos_cxc') && hasClientes;
  const canDiscount = hasFeature('', 'descuento_linea');

  const editingInv = initialState?.editingInvoice || null;
  const isConfirmedEdit =
    Boolean(editingInv) && (editingInv?.docStatus || 'CONFIRMADA') === 'CONFIRMADA';
  const editingDianStage = editingInv
    ? resolveDianStage(editingInv.dianStage, editingInv.cufe)
    : 'SIN_ENVIAR';

  const [form, setForm] = useState<StudioFormSnapshot>(createEmptyStudioSnapshot);
  const [comandaDialogOpen, setComandaDialogOpen] = useState(false);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [itemDialogMode, setItemDialogMode] = useState<ItemDialogMode>('PRODUCTO');

  const patchForm = (patch: Partial<StudioFormSnapshot>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    if (!open) {
      setItemDialogOpen(false);
      setComandaDialogOpen(false);
      return;
    }
    setForm(
      resolveInitialStudioSnapshot({
        editingInv,
        initialState,
        customers,
        contracts,
        tariffs,
        canDiscount,
        hasTallerModule,
        hasComandas,
        canCredit,
      })
    );
  }, [
    open,
    editingInv,
    initialState,
    customers,
    contracts,
    tariffs,
    canDiscount,
    hasTallerModule,
    hasComandas,
    canCredit,
  ]);

  const typeOptions = useMemo(
    () => buildInvoiceTypeOptions({ hasComandas, hasTallerModule, canCredit }),
    [hasComandas, hasTallerModule, canCredit]
  );

  const openComandaOrders = useMemo(
    () => comandaOrders.filter((ord) => (ord.items || []).length > 0),
    [comandaOrders]
  );

  const selectedComandaOrder = useMemo(
    () => comandaOrders.find((ord) => ord.id === form.linkedTableId) || null,
    [comandaOrders, form.linkedTableId]
  );

  const handleSelectCustomer = (custId: string) => {
    const cust = customers.find((c) => c.id === custId);
    if (!cust) {
      patchForm({
        customerId: custId,
        customerName: 'Consumidor Final Mostrador',
        customerNit: '222222222222',
        contractId: '',
        discountPct: '0',
      });
      return;
    }
    const cnt = contracts.find((ct) => ct.id === cust.contractId);
    const trf = tariffs.find((t) => t.id === (cnt?.tariffId || cust.tariffId));
    patchForm({
      customerId: custId,
      customerName: cust.name,
      customerNit: cust.nit,
      contractId: cust.contractId || '',
      discountPct: trf && canDiscount ? String(trf.discountPct) : '0',
    });
  };

  const handleSelectVehicle = (vehId: string) => {
    const found = vehicles.find((v) => v.id === vehId);
    if (!found) {
      patchForm({ vehicleId: vehId, plateOverride: '', currentKm: '', nextOilKm: '' });
      return;
    }
    const nextKmVal = found.nextOilKm ?? found.nextOilChangeKm ?? 0;
    patchForm({
      vehicleId: vehId,
      plateOverride: found.plate,
      currentKm: found.currentKm ? `${found.currentKm.toLocaleString('es-CO')} km` : '',
      nextOilKm: nextKmVal ? `${nextKmVal.toLocaleString('es-CO')} km` : '',
    });
    if (found.customerId) handleSelectCustomer(found.customerId);
  };

  const handleSelectComandaOrder = (ord: ComandaOrderOption) => {
    const mapped = mapComandaOrderToInvoiceItems(ord, products, comandaMenu, hasInventario);
    setForm((prev) => {
      const fillName =
        ord.customerName?.trim() &&
        !prev.customerId &&
        (!prev.customerName.trim() || prev.customerName === 'Consumidor Final Mostrador');
      return {
        ...prev,
        invoiceType: 'COMANDA',
        linkedTableId: ord.id,
        customerName: fillName ? ord.customerName!.trim() : prev.customerName,
        cart: mapped,
      };
    });
    setComandaDialogOpen(false);
    toast(`Orden ${ord.orderCode || ord.name} seleccionada (${mapped.length} servicio(s) cargados)`);
  };

  const openItemDialog = (preferredMode: ItemDialogMode) => {
    setItemDialogMode(preferredMode === 'PRODUCTO' && hasInventario ? 'PRODUCTO' : 'SERVICIO');
    setItemDialogOpen(true);
  };

  const addProductToCart = (p: ProductOption, customQty?: number) =>
    setForm((prev) => ({ ...prev, cart: appendProductToCart(prev.cart, p, customQty) }));

  const addServiceToCart = (item: Omit<InvoiceItemRecord, 'workerId'>) =>
    setForm((prev) => ({
      ...prev,
      cart: [
        ...prev.cart,
        { ...item, workerId: prev.invoiceType === 'TALLER' ? prev.mechanicId || undefined : undefined },
      ],
    }));

  const updateCartItem = (index: number, patch: Partial<InvoiceItemRecord>) =>
    setForm((prev) => ({ ...prev, cart: patchCartItemAt(prev.cart, index, patch) }));

  const selectedCustomer = customers.find((c) => c.id === form.customerId);
  const effectiveCreditMode = form.isCreditMode || form.invoiceType === 'CORPORATIVA_CXC';
  const totals = computeInvoiceTotals(
    form.cart,
    form.discountPct,
    canDiscount,
    effectiveCreditMode,
    form.amountPaidInput
  );

  const triggerSubmit = (saveMode: SaveModeKey, renderPrint: boolean) => {
    if (form.cart.length === 0) {
      toast('Agrega al menos un producto o servicio a la factura para continuar');
      return;
    }
    if (effectiveCreditMode && totals.pendingBalance > 0.009 && !form.customerId) {
      toast('Selecciona un cliente identificado para registrar saldo en Cartera CxC');
      return;
    }
    onSubmit(
      buildInvoiceSubmitPayload({
        editingInv,
        saveMode,
        renderPrint,
        snapshot: form,
        effectiveCreditMode,
        hasTallerModule,
        totals,
        selectedCustomer,
        vehicles,
        workers,
      })
    );
  };

  const setInvoiceType = (nextKey: InvoiceTypeKey) =>
    patchForm({
      invoiceType: nextKey,
      ...(nextKey === 'CORPORATIVA_CXC' ? { isCreditMode: true } : {}),
    });

  return {
    form, patchForm, setInvoiceType, hasClientes, hasInventario, hasTallerModule,
    editingInv, isConfirmedEdit, editingDianStage, typeOptions, openComandaOrders,
    selectedComandaOrder, selectedCustomer, effectiveCreditMode, totals,
    comandaDialogOpen, setComandaDialogOpen, itemDialogOpen, setItemDialogOpen,
    itemDialogMode, setItemDialogMode, handleSelectCustomer, handleSelectVehicle,
    handleSelectComandaOrder, openItemDialog, addProductToCart, addServiceToCart,
    updateCartItem, triggerSubmit,
  };
}
