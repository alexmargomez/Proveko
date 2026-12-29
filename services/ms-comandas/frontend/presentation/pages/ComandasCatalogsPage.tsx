import React from 'react';
import type {
  DiningTable,
  MenuItem,
  OrderHistoryRecord,
  WaiterRecord,
} from '../../domain/models';
import { ComandasHistorySection } from '../components/ComandasHistorySection';
import { MenuServicesSection } from '../components/MenuServicesSection';
import { TablesCatalogSection } from '../components/TablesCatalogSection';
import { WaitersDirectorySection } from '../components/WaitersDirectorySection';

export {
  TablesCatalogSection,
  MenuServicesSection,
  WaitersDirectorySection,
  ComandasHistorySection,
};

export type CatalogModuleKey =
  | 'catalogo_mesas'
  | 'carta_servicios'
  | 'directorio_meseros'
  | 'historial_comandas';

interface ComandasCatalogsPageProps {
  moduleKey: CatalogModuleKey;
  physicalTables: DiningTable[];
  tables: DiningTable[];
  menuItems: MenuItem[];
  waiters: WaiterRecord[];
  orderHistory: OrderHistoryRecord[];
  nextMenuCode: string;
  nextWaiterCode: string;
  busy: boolean;
  onRefresh: () => void;
  onOpenNewTable: () => void;
  onEditTable: (tbl: DiningTable) => void;
  onDeleteTable: (tbl: DiningTable) => void;
  onOpenTableDetail: (tbl: DiningTable) => void;
  onOpenNewDish: () => void;
  onEditDish: (item: MenuItem) => void;
  onDeleteDish: (item: MenuItem) => void;
  onOpenNewWaiter: () => void;
  onEditWaiter: (waiter: WaiterRecord) => void;
  onDeleteWaiter: (waiter: WaiterRecord) => void;
  onOpenInvoiceModule?: (invoiceNumber: string) => void;
}

export const ComandasCatalogsPage: React.FC<ComandasCatalogsPageProps> = ({
  moduleKey,
  physicalTables,
  tables,
  menuItems,
  waiters,
  orderHistory,
  nextMenuCode,
  nextWaiterCode,
  busy,
  onRefresh,
  onOpenNewTable,
  onEditTable,
  onDeleteTable,
  onOpenTableDetail,
  onOpenNewDish,
  onEditDish,
  onDeleteDish,
  onOpenNewWaiter,
  onEditWaiter,
  onDeleteWaiter,
  onOpenInvoiceModule,
}) => {
  if (moduleKey === 'catalogo_mesas') {
    return (
      <TablesCatalogSection
        tables={physicalTables}
        busy={busy}
        onOpenNewTable={onOpenNewTable}
        onEditTable={onEditTable}
        onDeleteTable={onDeleteTable}
        onOpenTableDetail={onOpenTableDetail}
      />
    );
  }
  if (moduleKey === 'carta_servicios') {
    return (
      <MenuServicesSection
        menuItems={menuItems}
        nextMenuCode={nextMenuCode}
        busy={busy}
        onOpenNewItem={onOpenNewDish}
        onEditItem={onEditDish}
        onDeleteItem={onDeleteDish}
      />
    );
  }
  if (moduleKey === 'directorio_meseros') {
    return (
      <WaitersDirectorySection
        waiters={waiters}
        tables={tables}
        nextWaiterCode={nextWaiterCode}
        busy={busy}
        onOpenNewWaiter={onOpenNewWaiter}
        onEditWaiter={onEditWaiter}
        onDeleteWaiter={onDeleteWaiter}
      />
    );
  }
  return (
    <ComandasHistorySection
      history={orderHistory}
      busy={busy}
      onRefresh={onRefresh}
      onOpenInvoiceModule={onOpenInvoiceModule}
    />
  );
};
