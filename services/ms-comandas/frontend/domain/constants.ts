import type { ChannelCardOption, OrderStage } from './models';

export const VALID_MODULES = [
  'mapa_mesas',
  'monitor_cocina',
  'catalogo_mesas',
  'carta_servicios',
  'directorio_meseros',
  'historial_comandas',
] as const;

export const TABLE_ZONE_OPTIONS = [
  { value: 'Salón Principal', label: 'Salón Principal' },
  { value: 'Terraza', label: 'Terraza' },
  { value: 'VIP / Reservados', label: 'VIP / Reservados' },
  { value: 'Barra', label: 'Barra' },
];

export const FLOOR_ZONE_PILLS = [
  'Todas las Zonas',
  'Salón Principal',
  'Terraza',
  'VIP / Reservados',
] as const;

export const DISH_CATEGORY_OPTIONS = [
  { value: 'Restaurante — Fuertes', label: 'Restaurante — Fuertes' },
  { value: 'Restaurante — Entradas', label: 'Restaurante — Entradas' },
  { value: 'Barra y Bebidas', label: 'Barra y Bebidas' },
  { value: 'Postres y Cafetería', label: 'Postres y Cafetería' },
  { value: 'Servicios y Eventos', label: 'Servicios y Eventos' },
];

export const DISH_TAX_OPTIONS = [
  { value: '8', label: '8% Impoconsumo' },
  { value: '19', label: '19% IVA' },
  { value: '0', label: '0% Exento' },
];

export const WAITER_SHIFT_OPTIONS = [
  { value: 'Turno Completo', label: 'Turno Completo' },
  { value: 'Turno Apertura', label: 'Turno Apertura (Mañana / Almuerzo)' },
  { value: 'Turno Tarde / Noche', label: 'Turno Tarde / Noche' },
  { value: 'Turno Noche', label: 'Turno Noche' },
  { value: 'Fin de Semana', label: 'Refuerzo Fin de Semana' },
];

export const PAYMENT_METHOD_OPTIONS = [
  { value: 'Efectivo en caja', label: 'Efectivo en caja' },
  { value: 'Efectivo contraentrega', label: 'Efectivo contraentrega' },
  { value: 'Tarjeta crédito / débito', label: 'Tarjeta crédito / débito' },
  { value: 'Datáfono inalámbrico', label: 'Datáfono inalámbrico' },
  { value: 'Transferencia electrónica', label: 'Transferencia electrónica' },
  { value: 'Pago con código QR', label: 'Pago con código QR' },
  { value: 'Factura electrónica corporativa', label: 'Factura electrónica corporativa' },
];

export const PICKUP_WINDOW_OPTIONS = [
  { value: 'Recoge en mostrador principal (15 min)', label: 'Mostrador principal — 15 min' },
  { value: 'Entrega rápida en bahía exterior (20 min)', label: 'Bahía exterior — 20 min' },
  { value: 'Empaque térmico corporativo (30 min)', label: 'Empaque térmico corporativo — 30 min' },
];

export const CHANNEL_TYPE_CARDS: ChannelCardOption[] = [
  {
    key: 'MESA',
    icon: '🪑',
    title: 'Servicio en Mesa',
    description: 'Apertura o adición de platos para mesas de salón, terraza o reservados VIP.',
    badge: 'Salón',
  },
  {
    key: 'DOMICILIO',
    icon: '🛵',
    title: 'Domicilio con Entrega',
    description: 'Captura de cliente, dirección exacta, empaque sellado y medio de recaudo.',
    badge: 'Despacho',
  },
  {
    key: 'PARA_LLEVAR',
    icon: '🛍️',
    title: 'Pedido Para Llevar',
    description: 'Orden empacada para retiro ágil del cliente directamente en mostrador.',
    badge: 'Mostrador',
  },
];

export const KITCHEN_NOTE_PRESETS = [
  'Término 3/4',
  'Término medio',
  'Bien asado',
  'Sin cebolla',
  'Salsa aparte',
  'Sin azúcar',
];

export const STAGE_LABELS: Record<OrderStage, string> = {
  LIBRE: 'Libre',
  NUEVA: 'Nueva',
  PREPARANDO: 'En preparación de cocina',
  LISTA: 'Lista para despacho',
  ENTREGADA: 'Pedido entregado',
};
