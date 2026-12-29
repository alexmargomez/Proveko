import React from 'react';
import { PkProgressBar } from '@platform/ui-sdk';
import { ProductStudioNature } from '../../domain/models';

interface ProductStudioPricingCardProps {
  productNature: ProductStudioNature;
  costPrice: string;
  salePrice: string;
  taxPct: string;
  stock: string;
  minStock: string;
  lotCode: string;
  expiryDate: string;
  previewMarginPct: number;
  onCostPriceChange: (v: string) => void;
  onSalePriceChange: (v: string) => void;
  onTaxPctChange: (v: string) => void;
  onStockChange: (v: string) => void;
  onMinStockChange: (v: string) => void;
  onLotCodeChange: (v: string) => void;
  onExpiryDateChange: (v: string) => void;
}

export const ProductStudioPricingCard: React.FC<ProductStudioPricingCardProps> = ({
  productNature,
  costPrice,
  salePrice,
  taxPct,
  stock,
  minStock,
  lotCode,
  expiryDate,
  previewMarginPct,
  onCostPriceChange,
  onSalePriceChange,
  onTaxPctChange,
  onStockChange,
  onMinStockChange,
  onLotCodeChange,
  onExpiryDateChange,
}) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">💰 Estructura de Costos, Tarifas y Punto de Reorden</div>
    </div>
    <div className="pk-card-body">
      <div className="pk-form-grid">
        <div className="pk-field">
          <label>Costo Unitario (COP)</label>
          <input
            type="number"
            min="0"
            step="any"
            value={costPrice}
            onChange={(e) => onCostPriceChange(e.target.value)}
          />
        </div>

        {productNature !== 'INSUMO' && (
          <div className="pk-field">
            <label>Precio Venta Comercial (COP)</label>
            <input
              type="number"
              min="0"
              step="any"
              value={salePrice}
              onChange={(e) => onSalePriceChange(e.target.value)}
            />
          </div>
        )}

        <div className="pk-field">
          <label>IVA (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            step="any"
            value={taxPct}
            onChange={(e) => onTaxPctChange(e.target.value)}
          />
        </div>

        <div className="pk-field">
          <label>Existencia Inicial</label>
          <input
            type="number"
            min="0"
            step="any"
            value={stock}
            onChange={(e) => onStockChange(e.target.value)}
          />
        </div>

        <div className="pk-field">
          <label>Stock Mínimo (Alerta Reorden)</label>
          <input
            type="number"
            min="0"
            step="any"
            value={minStock}
            onChange={(e) => onMinStockChange(e.target.value)}
          />
        </div>

        {productNature !== 'KIT' && (
          <>
            <div className="pk-field">
              <label>Código de Lote</label>
              <input
                value={lotCode}
                onChange={(e) => onLotCodeChange(e.target.value)}
                placeholder="Ej. LT-2026"
              />
            </div>

            <div className="pk-field">
              <label>Fecha de Vencimiento</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => onExpiryDateChange(e.target.value)}
              />
            </div>
          </>
        )}

        {productNature !== 'INSUMO' && Number(salePrice) > 0 && (
          <div className="pk-col-span-full">
            <PkProgressBar
              label="Margen Bruto Comercial Estimado"
              valueLabel={`${previewMarginPct.toFixed(1)}% sobre precio de venta`}
              pct={previewMarginPct}
              tone={
                previewMarginPct >= 25 ? 'emerald' : previewMarginPct >= 10 ? 'blue' : 'amber'
              }
            />
          </div>
        )}
      </div>
    </div>
  </div>
);
