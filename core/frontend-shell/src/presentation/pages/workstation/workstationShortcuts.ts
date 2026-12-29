export interface WorkstationShortcut {
  readonly key: string;
  readonly title: string;
  readonly sub: string;
  readonly icon: string;
  readonly onClick: () => void;
}

interface ShortcutContext {
  readonly hasService: (serviceKey: string) => boolean;
  readonly hasModule: (moduleKey: string) => boolean;
  readonly isCompanyAdmin: boolean;
  readonly navigateTo: (serviceKey: string, moduleKey?: string) => void;
  readonly setWorkstationView: (view: 'home' | 'users' | 'activate-modules' | 'service') => void;
}

export function buildWorkstationShortcuts(ctx: ShortcutContext): WorkstationShortcut[] {
  const { hasService, hasModule, isCompanyAdmin, navigateTo, setWorkstationView } = ctx;
  const defs: Array<WorkstationShortcut & { visible: boolean }> = [
    {
      key: 'pos',
      title: 'Crea una Venta o Factura POS',
      sub: 'Caja rápida y facturación',
      icon: 'ms-facturacion',
      visible: hasService('ms-facturacion'),
      onClick: () =>
        hasModule('pos_mostrador') ? navigateTo('ms-facturacion', 'pos_mostrador') : navigateTo('ms-facturacion'),
    },
    {
      key: 'quote',
      title: 'Crea una Cotización Comercial',
      sub: 'Propuestas para clientes',
      icon: 'ms-facturacion',
      visible: hasService('ms-facturacion') && hasModule('cotizaciones'),
      onClick: () => navigateTo('ms-facturacion', 'cotizaciones'),
    },
    {
      key: 'customer',
      title: 'Crea o Consulta un Tercero',
      sub: 'Clientes, convenios y cartera',
      icon: 'ms-clientes',
      visible: hasService('ms-clientes'),
      onClick: () => navigateTo('ms-clientes'),
    },
    {
      key: 'product',
      title: 'Gestiona Productos y Bodegas',
      sub: 'Existencias, kardex y traslados',
      icon: 'ms-inventario',
      visible: hasService('ms-inventario'),
      onClick: () => navigateTo('ms-inventario'),
    },
    {
      key: 'purchase',
      title: 'Registra una Compra o Gasto',
      sub: 'Proveedores y abastecimiento',
      icon: 'ms-compras',
      visible: hasService('ms-compras'),
      onClick: () => navigateTo('ms-compras'),
    },
    {
      key: 'cash',
      title: 'Recibo y Cuadre de Caja',
      sub: 'Turnos, ingresos y egresos',
      icon: 'ms-caja',
      visible: hasService('ms-caja'),
      onClick: () => navigateTo('ms-caja'),
    },
    {
      key: 'comandas',
      title: 'Atiende Mesas y Comandas',
      sub: 'Salón, cocina y barra',
      icon: 'ms-comandas',
      visible: hasService('ms-comandas'),
      onClick: () => navigateTo('ms-comandas'),
    },
    {
      key: 'taller',
      title: 'Recibe un Vehículo o Equipo',
      sub: 'Órdenes de servicio y técnicos',
      icon: 'ms-taller',
      visible: hasService('ms-taller'),
      onClick: () => navigateTo('ms-taller'),
    },
    {
      key: 'hotel',
      title: 'Habitaciones y Check-In',
      sub: 'Reservas y cargos de alojamiento',
      icon: 'ms-hoteleria',
      visible: hasService('ms-hoteleria'),
      onClick: () => navigateTo('ms-hoteleria'),
    },
    {
      key: 'bascula',
      title: 'Registra Pesaje en Báscula',
      sub: 'Destare de carga y despachos',
      icon: 'ms-bascula',
      visible: hasService('ms-bascula'),
      onClick: () => navigateTo('ms-bascula'),
    },
    {
      key: 'agenda',
      title: 'Agenda Citas y Reservas',
      sub: 'Programación de profesionales',
      icon: 'ms-agenda',
      visible: hasService('ms-agenda'),
      onClick: () => navigateTo('ms-agenda'),
    },
    {
      key: 'taquilla',
      title: 'Taquilla y Control de Acceso',
      sub: 'Entradas, boletería y QR',
      icon: 'ms-taquilla',
      visible: hasService('ms-taquilla'),
      onClick: () => navigateTo('ms-taquilla'),
    },
    {
      key: 'accounting',
      title: 'Comprobante Contable PUC',
      sub: 'Asientos y libros oficiales',
      icon: 'ms-contabilidad',
      visible: hasService('ms-contabilidad'),
      onClick: () => navigateTo('ms-contabilidad'),
    },
    {
      key: 'payroll',
      title: 'Personal y Liquidación Nómina',
      sub: 'Contratos y desprendibles',
      icon: 'ms-nomina',
      visible: hasService('ms-nomina'),
      onClick: () => navigateTo('ms-nomina'),
    },
    {
      key: 'reports',
      title: 'Reportes e Indicadores',
      sub: 'Consolidados y exportación CSV',
      icon: 'ms-reportes',
      visible: hasService('ms-reportes'),
      onClick: () => navigateTo('ms-reportes'),
    },
    {
      key: 'users',
      title: 'Usuarios y Servicios por Rol',
      sub: 'Crea empleados y define accesos',
      icon: 'users',
      visible: isCompanyAdmin,
      onClick: () => setWorkstationView('users'),
    },
    {
      key: 'modules',
      title: 'Activar Nuevos Módulos',
      sub: 'Amplía las herramientas de tu plan',
      icon: 'modules',
      visible: isCompanyAdmin,
      onClick: () => setWorkstationView('activate-modules'),
    },
  ];
  return defs.filter((item) => item.visible);
}
