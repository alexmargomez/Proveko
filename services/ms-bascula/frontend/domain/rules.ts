import type {
  AxleGroup,
  CargoRoute,
  Carrier,
  Driver,
  HeavyVehicle,
  RouteAggregate,
  ScaleTicket,
  TicketPillTab,
  VehicleAggregate,
} from './models';

export function classifyAxleGroup(axleConfig: string | undefined): AxleGroup {
  const norm = (axleConfig || '').toUpperCase();
  if (norm.includes('C2')) return 'c2_rigido';
  if (norm.includes('C3S')) return 'c3s_tractomula';
  if (norm.includes('C3')) return 'c3_dobletroque';
  return 'c3s_tractomula';
}

export function shortAxleBadge(axleConfig: string | undefined): string {
  const group = classifyAxleGroup(axleConfig);
  if (group === 'c2_rigido') return '2 Ejes C2';
  if (group === 'c3_dobletroque') return '3 Ejes C3';
  return 'Tractomula 3S2/3S3';
}

export function axleBadgeTone(group: AxleGroup): 'purple' | 'blue' | 'amber' {
  if (group === 'c3s_tractomula') return 'purple';
  if (group === 'c3_dobletroque') return 'blue';
  return 'amber';
}

export function getMaxLegalGrossKg(axleType: string): number {
  if (axleType === 'c2_rigido') return 17000;
  if (axleType === 'c3_dobletroque') return 28000;
  return 52000;
}

export function getSuggestedGrossForAxle(axleKey: string): string {
  if (axleKey === 'c2_rigido') return '15400';
  if (axleKey === 'c3_dobletroque') return '26400';
  return '48500';
}

export function getDefaultAxlePreset(axleKey: string): {
  axleConfig: string;
  tareKg: string;
  grossKg: string;
} {
  if (axleKey === 'c2_rigido') {
    return { axleConfig: 'C2 Camión Sencillo', tareKg: '6500', grossKg: '15400' };
  }
  if (axleKey === 'c3_dobletroque') {
    return { axleConfig: 'C3 Volqueta Dobletroque', tareKg: '11200', grossKg: '26400' };
  }
  return { axleConfig: 'C3S3 Tractocamión 6 Ejes', tareKg: '16200', grossKg: '48500' };
}

export function computeNetKg(grossKg: number, tareKg: number): number {
  return grossKg > tareKg && tareKg > 0 ? grossKg - tareKg : 0;
}

export function buildVehicleIndex(vehicles: readonly HeavyVehicle[]): Map<string, HeavyVehicle> {
  const map = new Map<string, HeavyVehicle>();
  for (const v of vehicles) {
    map.set(v.id, v);
    map.set(v.plate, v);
  }
  return map;
}

export function buildRouteStatsMap(tickets: readonly ScaleTicket[]): Map<string, RouteAggregate> {
  const stats = new Map<string, { tripsCount: number; totalNetKg: number }>();
  for (const tk of tickets) {
    const prev = stats.get(tk.cargoId);
    if (prev) {
      prev.tripsCount += 1;
      prev.totalNetKg += tk.netKg;
    } else {
      stats.set(tk.cargoId, { tripsCount: 1, totalNetKg: tk.netKg });
    }
  }
  return stats;
}

export function buildVehicleStatsMap(
  vehicles: readonly HeavyVehicle[],
  tickets: readonly ScaleTicket[]
): Map<string, VehicleAggregate> {
  const stats = new Map<string, VehicleAggregate>();
  for (const v of vehicles) {
    let tripsCount = 0;
    let totalNetKg = 0;
    for (const tk of tickets) {
      if (tk.vehicleId === v.id || tk.plate === v.plate) {
        tripsCount += 1;
        totalNetKg += tk.netKg;
      }
    }
    stats.set(v.id, { tripsCount, totalNetKg });
  }
  return stats;
}

export function buildTicketPills(
  tickets: readonly ScaleTicket[],
  routes: readonly CargoRoute[],
  vehicleMap: ReadonlyMap<string, HeavyVehicle>
): TicketPillTab[] {
  const counts: Record<AxleGroup, number> = {
    c2_rigido: 0,
    c3_dobletroque: 0,
    c3s_tractomula: 0,
  };
  const routeCounts = new Map<string, number>();

  for (const tk of tickets) {
    const veh = vehicleMap.get(tk.vehicleId) || vehicleMap.get(tk.plate);
    counts[classifyAxleGroup(veh?.axleConfig)] += 1;
    routeCounts.set(tk.cargoId, (routeCounts.get(tk.cargoId) || 0) + 1);
  }

  const basePills: TicketPillTab[] = [
    { key: 'all', label: 'Todos los Pesajes', count: tickets.length },
    { key: 'axle:c3s_tractomula', label: '🚜 Tractomula 3S2 / 3S3', count: counts.c3s_tractomula },
    { key: 'axle:c3_dobletroque', label: '🚛 Doble Troque 3 Ejes', count: counts.c3_dobletroque },
    { key: 'axle:c2_rigido', label: '🚚 Rígido 2 Ejes', count: counts.c2_rigido },
  ];

  const routePills: TicketPillTab[] = routes.slice(0, 3).map((r) => ({
    key: `route:${r.id}`,
    label: `📦 ${r.description}`,
    count: routeCounts.get(r.id) || 0,
  }));

  return [...basePills, ...routePills];
}

export function filterTickets(
  tickets: readonly ScaleTicket[],
  vehicleMap: ReadonlyMap<string, HeavyVehicle>,
  filters: { carrierFilter: string; ticketPill: string; ticketSearch: string }
): ScaleTicket[] {
  const q = filters.ticketSearch.trim().toLowerCase();
  return tickets.filter((tk) => {
    if (filters.carrierFilter && tk.carrierId !== filters.carrierFilter) return false;
    if (filters.ticketPill.startsWith('axle:')) {
      const targetAxle = filters.ticketPill.slice(5);
      const veh = vehicleMap.get(tk.vehicleId) || vehicleMap.get(tk.plate);
      if (classifyAxleGroup(veh?.axleConfig) !== targetAxle) return false;
    } else if (filters.ticketPill.startsWith('route:')) {
      const targetRoute = filters.ticketPill.slice(6);
      if (tk.cargoId !== targetRoute) return false;
    }
    if (!q) return true;
    return (
      tk.id.toLowerCase().includes(q) ||
      tk.plate.toLowerCase().includes(q) ||
      tk.driverName.toLowerCase().includes(q) ||
      tk.carrierName.toLowerCase().includes(q) ||
      tk.cargoDesc.toLowerCase().includes(q)
    );
  });
}

export function filterVehicles(vehicles: readonly HeavyVehicle[], rawQuery: string): HeavyVehicle[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [...vehicles];
  return vehicles.filter(
    (v) =>
      v.code.toLowerCase().includes(q) ||
      v.plate.toLowerCase().includes(q) ||
      v.brand.toLowerCase().includes(q) ||
      v.axleConfig.toLowerCase().includes(q)
  );
}

export function filterDrivers(drivers: readonly Driver[], rawQuery: string): Driver[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [...drivers];
  return drivers.filter(
    (d) =>
      d.code.toLowerCase().includes(q) ||
      d.name.toLowerCase().includes(q) ||
      d.docNumber.toLowerCase().includes(q)
  );
}

export function filterCarriers(carriers: readonly Carrier[], rawQuery: string): Carrier[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [...carriers];
  return carriers.filter(
    (c) =>
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      c.nit.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q)
  );
}

export function filterRoutes(routes: readonly CargoRoute[], rawQuery: string): CargoRoute[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return [...routes];
  return routes.filter(
    (r) =>
      r.code.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.origin.toLowerCase().includes(q) ||
      r.destination.toLowerCase().includes(q)
  );
}

export function orderVehiclesForAxle(vehicles: readonly HeavyVehicle[], axleType: string): HeavyVehicle[] {
  const matching = vehicles.filter((v) => classifyAxleGroup(v.axleConfig) === axleType);
  const others = vehicles.filter((v) => classifyAxleGroup(v.axleConfig) !== axleType);
  return [...matching, ...others];
}

export function validateScaleTicketWeights(grossKg: number, tareKg: number): string | null {
  if (!Number.isFinite(tareKg) || tareKg <= 0) {
    return 'El peso tara debe ser un valor positivo mayor a cero';
  }
  if (!Number.isFinite(grossKg) || grossKg <= tareKg) {
    return 'El peso bruto debe ser estrictamente mayor al peso tara';
  }
  return null;
}

export function validateVehicleForm(plate: string, brand: string, tareKg: number): string | null {
  if (plate.trim().length < 5 || !brand.trim() || !Number.isFinite(tareKg) || tareKg <= 0) {
    return 'Ingresa placa válida, marca del tractocamión y peso tara de referencia mayor a cero';
  }
  return null;
}

export function validateDriverForm(name: string, docNumber: string): string | null {
  if (!name.trim() || !docNumber.trim()) {
    return 'Ingresa el nombre completo y documento del conductor';
  }
  return null;
}

export function validateCarrierForm(name: string, nit: string): string | null {
  if (!name.trim() || !nit.trim()) {
    return 'Ingresa razón social y NIT de la empresa transportadora';
  }
  return null;
}

export function validateRouteForm(description: string): string | null {
  if (!description.trim()) {
    return 'Ingresa la descripción del tipo de carga o ruta';
  }
  return null;
}

export { buildTicketPrintPayload } from './printPayload';
