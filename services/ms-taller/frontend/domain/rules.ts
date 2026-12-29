import type {
  BayCounts,
  CreateOrderInput,
  CreateVehicleInput,
  CreateWorkerInput,
  CustomerOption,
  OilHealthStatus,
  OrderBayKey,
  OrderFormDraft,
  OrderProcessStep,
  ProcessSubStage,
  SoatStatus,
  Vehicle,
  VehicleFormDraft,
  WorkOrder,
  Worker,
  WorkerFormDraft,
} from './models';

export type ValidationResult<T> =
  | { readonly ok: true; readonly input: T }
  | { readonly ok: false; readonly error: string };

export function resolveOrderBay(
  ord: WorkOrder,
  processSubStage: Readonly<Record<string, ProcessSubStage>>
): OrderBayKey {
  if (ord.status === 'Recibido') return 'recepcion';
  if (ord.status === 'En Proceso') {
    const explicit = processSubStage[ord.id];
    if (explicit) return explicit;
    const lower = (ord.serviceDesc || '').toLowerCase();
    if (
      lower.includes('diagnóstico') ||
      lower.includes('diagnostico') ||
      lower.includes('escáner') ||
      lower.includes('peritaje')
    ) {
      return 'diagnostico';
    }
    return 'reparacion';
  }
  return 'entrega';
}

export function buildOrderProcessSteps(
  ord: WorkOrder,
  processSubStage: Readonly<Record<string, ProcessSubStage>>
): OrderProcessStep[] {
  const bay = resolveOrderBay(ord, processSubStage);
  if (ord.status === 'Entregado') {
    return [
      { step: 1, label: 'Recepción', status: 'done' },
      { step: 2, label: 'Diagnóstico', status: 'done' },
      { step: 3, label: 'Reparación', status: 'done' },
      { step: 4, label: 'Entregado', status: 'done' },
    ];
  }
  if (bay === 'entrega') {
    return [
      { step: 1, label: 'Recepción', status: 'done' },
      { step: 2, label: 'Diagnóstico', status: 'done' },
      { step: 3, label: 'Reparación', status: 'done' },
      { step: 4, label: 'Entrega POS', status: 'active' },
    ];
  }
  if (bay === 'reparacion') {
    return [
      { step: 1, label: 'Recepción', status: 'done' },
      { step: 2, label: 'Diagnóstico', status: 'done' },
      { step: 3, label: 'Reparación', status: 'active' },
      { step: 4, label: 'Entrega', status: 'pending' },
    ];
  }
  if (bay === 'diagnostico') {
    return [
      { step: 1, label: 'Recepción', status: 'done' },
      { step: 2, label: 'Diagnóstico', status: 'active' },
      { step: 3, label: 'Reparación', status: 'pending' },
      { step: 4, label: 'Entrega', status: 'pending' },
    ];
  }
  return [
    { step: 1, label: 'Recepción', status: 'active' },
    { step: 2, label: 'Diagnóstico', status: 'pending' },
    { step: 3, label: 'Reparación', status: 'pending' },
    { step: 4, label: 'Entrega', status: 'pending' },
  ];
}

export function evaluateSoatStatus(soatDate: string): SoatStatus {
  if (!soatDate) return { label: 'SOAT sin fecha', tone: 'amber', isAlert: true };
  const today = new Date().toISOString().slice(0, 10);
  if (soatDate < today) return { label: `SOAT Vencido (${soatDate})`, tone: 'rose', isAlert: true };
  const diffDays = Math.ceil((new Date(soatDate).getTime() - new Date(today).getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 45) return { label: `SOAT vence en ${diffDays}d`, tone: 'amber', isAlert: true };
  return { label: `SOAT vigente (${soatDate})`, tone: 'emerald', isAlert: false };
}

export function evaluateVehicleOilHealth(vehicle: Vehicle): OilHealthStatus {
  const soatInfo = evaluateSoatStatus(vehicle.soatExpiry);
  const kmRemaining = Math.max(0, (vehicle.nextOilKm || vehicle.currentKm + 5000) - vehicle.currentKm);
  const oilLifePct = Math.min(100, Math.round((kmRemaining / 5000) * 100));
  const oilTone = oilLifePct <= 20 ? 'rose' : oilLifePct <= 45 ? 'amber' : 'emerald';
  return {
    kmRemaining,
    oilLifePct,
    oilTone,
    hasAlert: soatInfo.isAlert || kmRemaining <= 1000,
  };
}

export function computeBayCounts(
  orders: readonly WorkOrder[],
  processSubStage: Readonly<Record<string, ProcessSubStage>>
): BayCounts {
  let recepcion = 0;
  let diagnostico = 0;
  let reparacion = 0;
  let entrega = 0;
  let entregadas = 0;
  for (const o of orders) {
    if (o.status === 'Entregado') {
      entregadas += 1;
      continue;
    }
    const b = resolveOrderBay(o, processSubStage);
    if (b === 'recepcion') recepcion += 1;
    else if (b === 'diagnostico') diagnostico += 1;
    else if (b === 'reparacion') reparacion += 1;
    else entrega += 1;
  }
  return { recepcion, diagnostico, reparacion, entrega, entregadas };
}

export function filterWorkOrders(
  orders: readonly WorkOrder[],
  orderStagePill: string,
  orderSearch: string,
  processSubStage: Readonly<Record<string, ProcessSubStage>>
): WorkOrder[] {
  const q = orderSearch.trim().toLowerCase();
  return orders.filter((ord) => {
    if (orderStagePill !== 'ALL') {
      if (orderStagePill === 'ENTREGADAS') {
        if (ord.status !== 'Entregado') return false;
      } else {
        if (ord.status === 'Entregado') return false;
        if (resolveOrderBay(ord, processSubStage) !== orderStagePill) return false;
      }
    }
    if (!q) return true;
    return (
      ord.id.toLowerCase().includes(q) ||
      ord.plate.toLowerCase().includes(q) ||
      ord.vehicleBrand.toLowerCase().includes(q) ||
      ord.customerName.toLowerCase().includes(q) ||
      ord.serviceDesc.toLowerCase().includes(q) ||
      (ord.workerName || '').toLowerCase().includes(q)
    );
  });
}

export function filterVehicles(
  vehicles: readonly Vehicle[],
  vehicleAlertPill: string,
  vehicleSearch: string
): Vehicle[] {
  const q = vehicleSearch.trim().toLowerCase();
  return vehicles.filter((v) => {
    const { hasAlert } = evaluateVehicleOilHealth(v);
    if (vehicleAlertPill === 'ALERT' && !hasAlert) return false;
    if (vehicleAlertPill === 'OK' && hasAlert) return false;
    if (!q) return true;
    return (
      v.plate.toLowerCase().includes(q) ||
      v.brand.toLowerCase().includes(q) ||
      v.vehicleType.toLowerCase().includes(q) ||
      v.customerName.toLowerCase().includes(q)
    );
  });
}

export function countAlertVehicles(vehicles: readonly Vehicle[]): number {
  return vehicles.filter((v) => evaluateVehicleOilHealth(v).hasAlert).length;
}

export function computeMaxWorkerGross(workers: readonly Worker[]): number {
  return Math.max(500000, ...workers.map((w) => w.totalDayGross || 0));
}

export function validateVehicleDraft(
  draft: VehicleFormDraft,
  customers: readonly CustomerOption[]
): ValidationResult<CreateVehicleInput> {
  const cleanPlate = draft.plate.trim().toUpperCase();
  const kmNum = Number(draft.currentKm || 0);
  if (cleanPlate.length < 5 || !draft.brand.trim()) {
    return { ok: false, error: 'Ingresa una placa válida y la marca/línea del vehículo' };
  }
  if (!Number.isFinite(kmNum) || kmNum < 0) {
    return { ok: false, error: 'Ingresa un kilometraje actual válido' };
  }
  const matchedCrm = customers.find((c) => c.id === draft.customerId);
  const resolvedOwner = draft.customerName.trim() || matchedCrm?.name || 'Propietario General';
  const resolvedCustomerId = draft.customerName.trim() ? '' : matchedCrm?.id || '';
  return {
    ok: true,
    input: {
      plate: cleanPlate,
      brand: draft.brand.trim(),
      vehicleType: draft.vehicleType,
      customerId: resolvedCustomerId,
      customerName: resolvedOwner,
      currentKm: Math.floor(kmNum),
      soatExpiry: draft.soatExpiry,
    },
  };
}

export function validateOrderDraft(
  draft: OrderFormDraft,
  customers: readonly CustomerOption[]
): ValidationResult<CreateOrderInput> {
  let composedDesc = draft.serviceDesc.trim();
  const symptom = draft.reportedSymptom.trim();
  if (!composedDesc) {
    if (draft.intakeType === 'correctivo') {
      composedDesc = `${draft.correctiveSystem}: intervención correctiva y ajuste técnico`;
    } else if (draft.intakeType === 'peritaje') {
      composedDesc = `${draft.diagnosticScope}${symptom ? ` — Síntoma: ${symptom}` : ''}`;
    }
  } else if (
    draft.intakeType === 'correctivo' &&
    !composedDesc.toLowerCase().includes(draft.correctiveSystem.toLowerCase().slice(0, 6))
  ) {
    composedDesc = `[${draft.correctiveSystem}] ${composedDesc}`;
  } else if (draft.intakeType === 'peritaje' && symptom && !composedDesc.includes(symptom)) {
    composedDesc = `${composedDesc} — Síntoma: ${symptom}`;
  }

  if (!draft.vehicleId || !composedDesc) {
    return { ok: false, error: 'Selecciona la placa del vehículo y describe el trabajo o diagnóstico' };
  }
  const kmNum = Number(draft.currentKm || 0);
  const estNum = Number(draft.totalEstimated || 0);
  if (!Number.isFinite(kmNum) || kmNum < 0 || !Number.isFinite(estNum) || estNum < 0) {
    return { ok: false, error: 'Verifica el kilometraje de ingreso y el valor estimado' };
  }
  const matchedCrm = customers.find((c) => c.id === draft.customerId);
  const resolvedName = draft.ownerNameOverride.trim() || matchedCrm?.name || '';
  return {
    ok: true,
    input: {
      customerId: draft.customerId,
      customerName: resolvedName,
      vehicleId: draft.vehicleId,
      workerId: draft.workerId,
      currentKm: Math.floor(kmNum),
      serviceDesc: composedDesc,
      totalEstimated: estNum,
    },
  };
}

export function validateWorkerDraft(draft: WorkerFormDraft): ValidationResult<CreateWorkerInput> {
  const pct = Number(draft.commissionPct || 0);
  if (!draft.name.trim() || !Number.isFinite(pct) || pct < 0 || pct > 100) {
    return {
      ok: false,
      error: 'Ingresa el nombre del especialista y un porcentaje de comisión entre 0% y 100%',
    };
  }
  return {
    ok: true,
    input: {
      name: draft.name.trim(),
      docNumber: draft.docNumber.trim(),
      specialty: draft.specialty.trim(),
      commissionPct: pct,
      phone: draft.phone.trim(),
    },
  };
}
