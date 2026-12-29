import {
  VALID_MODULES,
  type AddExtraChargeInput,
  type CheckInDraft,
  type CheckInInput,
  type CreateRoomDraft,
  type CreateRoomInput,
  type ExtraChargeDraft,
  type HotelModuleKey,
  type HotelRoom,
  type RoomStayStep,
  type StayHistoryRecord,
  type ValidationResult,
} from './models';

export function formatStayDateTime(iso?: string): string {
  const clean = (iso || '').trim();
  if (!clean) return '—';
  const parsed = new Date(clean);
  if (Number.isNaN(parsed.getTime())) return clean;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${pad(
    parsed.getHours()
  )}:${pad(parsed.getMinutes())}`;
}

export function extractStayDateKey(iso?: string): string {
  const clean = (iso || '').trim();
  if (!clean) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
    const parsed = new Date(clean);
    if (!Number.isNaN(parsed.getTime())) {
      const pad = (n: number) => String(n).padStart(2, '0');
      return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
    }
    return clean.slice(0, 10);
  }
  return '';
}

export function resolveActiveHotelTab(
  activeModuleKey: string,
  hasModule: (key: string) => boolean
): HotelModuleKey {
  if ((VALID_MODULES as readonly string[]).includes(activeModuleKey) && hasModule(activeModuleKey)) {
    return activeModuleKey as HotelModuleKey;
  }
  return VALID_MODULES.find((m) => hasModule(m)) || 'recepcion_habitaciones';
}

export interface RoomPartitionSummary {
  readonly availableRooms: HotelRoom[];
  readonly occupiedRooms: HotelRoom[];
  readonly maintenanceRooms: HotelRoom[];
  readonly activeHotelTotal: number;
  readonly occupancyPct: number;
  readonly distinctFloors: string[];
}

export function partitionRooms(rooms: readonly HotelRoom[]): RoomPartitionSummary {
  const availableRooms = rooms.filter((r) => r.status === 'Disponible');
  const occupiedRooms = rooms.filter((r) => r.status === 'Ocupada');
  const maintenanceRooms = rooms.filter((r) => r.status !== 'Disponible' && r.status !== 'Ocupada');
  const activeHotelTotal = occupiedRooms.reduce(
    (acc, r) => acc + r.nightlyRate * Math.max(1, r.nights) + (r.extrasTotal || 0),
    0
  );
  const occupancyPct = rooms.length > 0 ? Math.round((occupiedRooms.length / rooms.length) * 100) : 0;

  const floorSet = new Set<string>();
  rooms.forEach((r) => {
    if (r.floor) floorSet.add(r.floor);
  });

  return {
    availableRooms,
    occupiedRooms,
    maintenanceRooms,
    activeHotelTotal,
    occupancyPct,
    distinctFloors: Array.from(floorSet),
  };
}

export function filterRooms(
  rooms: readonly HotelRoom[],
  statusPillFilter: string,
  floorPillFilter: string,
  roomSearch: string
): HotelRoom[] {
  const q = roomSearch.trim().toLowerCase();
  return rooms.filter((rm) => {
    if (statusPillFilter === 'Disponible' && rm.status !== 'Disponible') return false;
    if (statusPillFilter === 'Ocupada' && rm.status !== 'Ocupada') return false;
    if (statusPillFilter === 'Mantenimiento' && (rm.status === 'Disponible' || rm.status === 'Ocupada')) {
      return false;
    }
    if (floorPillFilter !== 'ALL' && rm.floor !== floorPillFilter) return false;
    if (!q) return true;
    return (
      rm.roomNumber.toLowerCase().includes(q) ||
      rm.roomType.toLowerCase().includes(q) ||
      rm.floor.toLowerCase().includes(q) ||
      (rm.guestName || '').toLowerCase().includes(q) ||
      (rm.checkInCode || '').toLowerCase().includes(q)
    );
  });
}

export function filterStayHistory(
  stayHistory: readonly StayHistoryRecord[],
  dateFrom: string,
  dateTo: string,
  search: string
): StayHistoryRecord[] {
  const q = search.trim().toLowerCase();
  return stayHistory.filter((rec) => {
    const outDate = extractStayDateKey(rec.checkOutAt);
    if (dateFrom && outDate && outDate < dateFrom) return false;
    if (dateTo && outDate && outDate > dateTo) return false;
    if (!q) return true;
    const chargeMatch = (rec.charges || []).some((ch) => ch.concept.toLowerCase().includes(q));
    return (
      (rec.checkInCode || '').toLowerCase().includes(q) ||
      (rec.invoiceNumber || '').toLowerCase().includes(q) ||
      (rec.roomNumber || '').toLowerCase().includes(q) ||
      (rec.guestName || '').toLowerCase().includes(q) ||
      (rec.guestDoc || '').toLowerCase().includes(q) ||
      (rec.roomType || '').toLowerCase().includes(q) ||
      chargeMatch
    );
  });
}

export interface StayHistoryTotals {
  readonly totalBilled: number;
  readonly totalNights: number;
  readonly totalExtras: number;
}

export function computeStayHistoryTotals(records: readonly StayHistoryRecord[]): StayHistoryTotals {
  return {
    totalBilled: records.reduce((acc, r) => acc + r.grandTotal, 0),
    totalNights: records.reduce((acc, r) => acc + Math.max(1, r.nights), 0),
    totalExtras: records.reduce((acc, r) => acc + r.extrasTotal, 0),
  };
}

export interface RoomTotals {
  readonly occupied: boolean;
  readonly available: boolean;
  readonly stayNights: number;
  readonly lodgingSubtotal: number;
  readonly roomTotal: number;
}

export function computeRoomTotals(rm: HotelRoom): RoomTotals {
  const occupied = rm.status === 'Ocupada';
  const available = rm.status === 'Disponible';
  const stayNights = Math.max(1, rm.nights || 1);
  const lodgingSubtotal = rm.nightlyRate * stayNights;
  const roomTotal = occupied ? lodgingSubtotal + (rm.extrasTotal || 0) : rm.nightlyRate;
  return { occupied, available, stayNights, lodgingSubtotal, roomTotal };
}

export function buildRoomStayNodes(rm: HotelRoom): RoomStayStep[] {
  if (rm.status === 'Ocupada') {
    return [
      { step: 1, label: 'Check-In', sublabel: rm.checkInCode || 'Activo', status: 'done' },
      { step: 2, label: 'Estadía', sublabel: `${Math.max(1, rm.nights || 1)}n`, status: 'active' },
      { step: 3, label: 'Check-Out', sublabel: 'Caja POS', status: 'pending' },
    ];
  }
  return [
    { step: 1, label: 'Check-In', status: 'pending' },
    { step: 2, label: 'Estadía', status: 'pending' },
    { step: 3, label: 'Check-Out', status: 'pending' },
  ];
}

export function validateAndBuildCheckInInput(draft: CheckInDraft): ValidationResult<CheckInInput> {
  if (!draft.selectedRoomId) {
    return {
      ok: false,
      error: 'Selecciona una habitación disponible o registra una nueva habitación',
    };
  }
  const stayNights = Number(draft.nights || 0);
  if (!Number.isFinite(stayNights) || stayNights < 1) {
    return { ok: false, error: 'El número de noches debe ser de al menos 1' };
  }

  let guestId = '';
  let guestName = '';
  let guestDoc = '';

  if (draft.effectiveManualMode) {
    guestName = draft.manualGuestName.trim();
    guestDoc = draft.manualGuestDoc.trim();
    if (!guestName) {
      return { ok: false, error: 'Ingresa el nombre completo o razón social del huésped' };
    }
    const companyRef = draft.corporateCompanyRef.trim();
    if (draft.guestProfileType === 'corporativo' && companyRef && !guestName.includes(companyRef)) {
      guestName = `${guestName} (${companyRef})`;
    }
  } else {
    const chosen = draft.customers.find((c) => c.id === draft.selectedGuestId);
    if (!chosen) {
      return {
        ok: false,
        error: 'Selecciona un huésped del directorio o ingresa sus datos manualmente',
      };
    }
    guestId = chosen.id;
    guestName = chosen.name;
    guestDoc = chosen.nit || '';
  }

  return {
    ok: true,
    input: {
      roomId: draft.selectedRoomId,
      guestId,
      guestName,
      guestDoc,
      nights: Math.floor(stayNights),
    },
  };
}

export function validateAndBuildCreateRoomInput(
  draft: CreateRoomDraft
): ValidationResult<CreateRoomInput> {
  const rate = Number(draft.nightlyRate || 0);
  const cleanNumber = draft.roomNumber.trim();
  if (!cleanNumber || !Number.isFinite(rate) || rate <= 0) {
    return { ok: false, error: 'Ingresa el número de habitación y una tarifa por noche válida' };
  }
  return {
    ok: true,
    input: {
      roomNumber: cleanNumber,
      roomType: draft.roomType,
      floor: draft.floor,
      nightlyRate: rate,
    },
  };
}

export function validateAndBuildExtraChargeInput(
  draft: ExtraChargeDraft
): ValidationResult<AddExtraChargeInput> {
  const amt = Number(draft.amount || 0);
  const cleanConcept = draft.concept.trim();
  if (!cleanConcept || !Number.isFinite(amt) || amt <= 0) {
    return { ok: false, error: 'Ingresa el concepto del consumo y un valor mayor a cero' };
  }
  return {
    ok: true,
    input: {
      concept: cleanConcept,
      amount: amt,
    },
  };
}
