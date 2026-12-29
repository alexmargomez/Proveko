import React, { useMemo, useState } from 'react';
import {
  formatCop,
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkSelect,
  PkTypeCards,
} from '@platform/ui-sdk';
import { ProductDraftParams } from '../../application/actions';
import {
  PRODUCT_NATURE_OPTIONS,
  ProductStudioNature,
  SupplierRef,
  Warehouse,
} from '../../domain/models';
import { computePreviewMarginPct } from '../../domain/rules';
import { ProductStudioPricingCard } from './ProductStudioPricingCard';

interface ProductStudioDialogProps {
  open: boolean;
  nextProductCode: string;
  warehouses: Warehouse[];
  suppliers: SupplierRef[];
  warehouseId: string;
  busy: boolean;
  onWarehouseChange: (id: string) => void;
  onOpenNewWarehouse: () => void;
  onClose: () => void;
  onSubmit: (draft: Omit<ProductDraftParams, 'suppliers'>) => Promise<boolean>;
}

export const ProductStudioDialog: React.FC<ProductStudioDialogProps> = ({
  open,
  nextProductCode,
  warehouses,
  suppliers,
  warehouseId,
  busy,
  onWarehouseChange,
  onOpenNewWarehouse,
  onClose,
  onSubmit,
}) => {
  const [productNature, setProductNature] = useState<ProductStudioNature>('FISICO');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('General');
  const [supplierId, setSupplierId] = useState('');
  const [costPrice, setCostPrice] = useState('0');
  const [salePrice, setSalePrice] = useState('0');
  const [taxPct, setTaxPct] = useState('19');
  const [stock, setStock] = useState('0');
  const [minStock, setMinStock] = useState('5');
  const [lotCode, setLotCode] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  const handleNatureChange = (nextKey: string) => {
    const key = nextKey as ProductStudioNature;
    setProductNature(key);
    if (key === 'INSUMO') {
      setCategory('Insumos Operativos');
      setSalePrice('0');
    } else if (key === 'KIT') {
      setCategory('Kit Comercial');
      setLotCode('');
      setExpiryDate('');
    } else {
      setCategory('Mercancía General');
    }
  };

  const previewMarginPct = useMemo(
    () => computePreviewMarginPct(Number(costPrice) || 0, Number(salePrice) || 0),
    [costPrice, salePrice]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSubmit({
      nature: productNature,
      name,
      category,
      warehouseId,
      supplierId,
      costPrice: Number(costPrice) || 0,
      salePrice: Number(salePrice) || 0,
      taxPct: Number(taxPct) || 0,
      stock: Number(stock) || 0,
      minStock: Number(minStock) || 0,
      lotCode,
      expiryDate,
    }).then((ok) => {
      if (!ok) return;
      setName('');
      setCostPrice('0');
      setSalePrice('0');
      setStock('0');
      setLotCode('');
      setExpiryDate('');
    });
  };

  return (
    <PkFullscreenDialog
      open={open}
      title="Estudio Maestro de Alta de Producto y Existencias"
      subtitle="Configura la ficha logística, costo inicial, punto de reorden y trazabilidad según la naturaleza del ítem."
      badge={{ label: nextProductCode, tone: 'blue' }}
      onClose={onClose}
      subheader={
        <PkTypeCards
          label="Naturaleza Logística de la Referencia"
          options={PRODUCT_NATURE_OPTIONS}
          value={productNature}
          onChange={handleNatureChange}
        />
      }
      footerLeft={
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <span className="pk-badge pk-badge-blue">{nextProductCode}</span>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>
            Capital inicial en bodega:{' '}
            {formatCop((Number(stock) || 0) * (Number(costPrice) || 0))}
          </span>
        </div>
      }
      footerActions={
        <>
          <button
            type="button"
            className="pk-btn pk-btn-outline"
            onClick={onClose}
            disabled={busy}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="pk-fs-product-form"
            className="pk-btn pk-btn-primary"
            disabled={busy}
          >
            {busy ? 'Guardando...' : '💾 Guardar Referencia en Almacén'}
          </button>
        </>
      }
    >
      <form id="pk-fs-product-form" onSubmit={handleSubmit} className="pk-stack">
        <div className="pk-card" style={{ overflow: 'visible' }}>
          <div className="pk-card-head">
            <div className="pk-card-title">
              {productNature === 'INSUMO'
                ? '🧪 Identificación del Insumo Operativo y Almacén'
                : productNature === 'KIT'
                ? '🛠️ Definición del Kit / Referencia Comercial'
                : '📦 Identificación de Mercancía y Ubicación en Bodega'}
            </div>
          </div>
          <div className="pk-card-body">
            <div className="pk-form-grid">
              <PkAutoCodeInput label="Código SKU" value={nextProductCode} />

              <div className="pk-field">
                <label>Categoría / Familia</label>
                <input value={category} onChange={(e) => setCategory(e.target.value)} />
              </div>

              <PkSelect
                label="Bodega Asignada"
                items={warehouses}
                value={warehouseId}
                onChange={onWarehouseChange}
                getValue={(w) => w.id}
                getLabel={(w) => `${w.code} — ${w.name}`}
                onCreateNew={onOpenNewWarehouse}
                createLabel="+ Bodega"
                searchable
              />

              <div className="pk-field pk-col-span-2">
                <label>Nombre Oficial del Producto o Referencia *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    productNature === 'INSUMO'
                      ? 'Ej. Desengrasante Biodegradable Galón'
                      : productNature === 'KIT'
                      ? 'Ej. Kit Mantenimiento Preventivo 10.000 Km'
                      : 'Ej. Filtro de Aire Industrial Alta Eficiencia'
                  }
                />
              </div>

              {suppliers.length > 0 && (
                <PkSelect
                  label="Proveedor Habitual"
                  items={suppliers}
                  value={supplierId}
                  onChange={setSupplierId}
                  getValue={(s) => s.id}
                  getLabel={(s) => s.name}
                  emptyLabel="Sin proveedor asignado"
                  searchable
                />
              )}
            </div>
          </div>
        </div>

        <ProductStudioPricingCard
          productNature={productNature}
          costPrice={costPrice}
          salePrice={salePrice}
          taxPct={taxPct}
          stock={stock}
          minStock={minStock}
          lotCode={lotCode}
          expiryDate={expiryDate}
          previewMarginPct={previewMarginPct}
          onCostPriceChange={setCostPrice}
          onSalePriceChange={setSalePrice}
          onTaxPctChange={setTaxPct}
          onStockChange={setStock}
          onMinStockChange={setMinStock}
          onLotCodeChange={setLotCode}
          onExpiryDateChange={setExpiryDate}
        />
      </form>
    </PkFullscreenDialog>
  );
};
