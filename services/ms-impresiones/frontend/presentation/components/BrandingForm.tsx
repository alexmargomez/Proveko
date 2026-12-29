import React from 'react';
import { PkSimpleSelect } from '@platform/ui-sdk';
import type { BrandingConfig, CanvasPreviewVariant } from '../../domain/models';
import { CURATED_BRAND_SWATCHES, PRINT_FORMAT_OPTIONS } from '../../domain/rules';

export interface BrandingFormProps {
  readonly form: BrandingConfig;
  readonly safeColor: string;
  readonly canvasVariant: CanvasPreviewVariant;
  readonly saving: boolean;
  readonly previewing: boolean;
  readonly onUpdateField: <K extends keyof BrandingConfig>(key: K, value: BrandingConfig[K]) => void;
  readonly onSelectDefaultFormat: (val: string) => void;
  readonly onSamplePrint: (variant?: string) => Promise<void>;
  readonly onSave: (e?: React.FormEvent) => Promise<void>;
}

export const BrandingForm: React.FC<BrandingFormProps> = ({
  form,
  safeColor,
  canvasVariant,
  saving,
  previewing,
  onUpdateField,
  onSelectDefaultFormat,
  onSamplePrint,
  onSave,
}) => (
  <form onSubmit={(e) => void onSave(e)} className="pk-stack">
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">🎨 1. Identidad Corporativa y Color de Marca</div>
        <span className="pk-badge pk-badge-blue">Transversal</span>
      </div>
      <div className="pk-card-body">
        <div className="pk-form-grid cols-2">
          <div className="pk-field pk-col-span-full">
            <label>Razón Social / Nombre Comercial *</label>
            <input
              required
              value={form.companyName}
              onChange={(e) => onUpdateField('companyName', e.target.value)}
              placeholder="Ej: Inversiones y Servicios S.A.S."
            />
          </div>

          <div className="pk-field">
            <label>NIT Empresarial *</label>
            <input
              required
              value={form.nit}
              onChange={(e) => onUpdateField('nit', e.target.value)}
              placeholder="Ej: 901.482.190-4"
            />
          </div>

          <div className="pk-field">
            <label>Régimen Tributario</label>
            <input
              value={form.taxRegime}
              onChange={(e) => onUpdateField('taxRegime', e.target.value)}
              placeholder="Responsable de IVA — Régimen Ordinario"
            />
          </div>

          <div className="pk-field pk-col-span-full">
            <label>Color Institucional (#RRGGBB) y Paleta Ejecutiva</label>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="color"
                value={safeColor}
                onChange={(e) => onUpdateField('primaryColor', e.target.value)}
                style={{ width: 50, height: 40, padding: 2, cursor: 'pointer', flexShrink: 0 }}
              />
              <input
                style={{ maxWidth: 140 }}
                value={form.primaryColor}
                onChange={(e) => onUpdateField('primaryColor', e.target.value)}
                placeholder="#023047"
              />
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                {CURATED_BRAND_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    title={`Aplicar tono ${hex}`}
                    onClick={() => onUpdateField('primaryColor', hex)}
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 999,
                      background: hex,
                      border: safeColor.toLowerCase() === hex ? '3px solid #38bdf8' : '2px solid #ffffff',
                      boxShadow: '0 2px 6px rgba(15, 23, 42, 0.22)',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">📍 2. Domicilio Fiscal y Canales de Atención</div>
      </div>
      <div className="pk-card-body">
        <div className="pk-form-grid cols-2">
          <div className="pk-field pk-col-span-full">
            <label>Dirección Principal y Ciudad</label>
            <input
              value={form.address}
              onChange={(e) => onUpdateField('address', e.target.value)}
              placeholder="Calle / Carrera y Ciudad"
            />
          </div>

          <div className="pk-field">
            <label>Teléfono / PBX / WhatsApp</label>
            <input
              value={form.phone}
              onChange={(e) => onUpdateField('phone', e.target.value)}
              placeholder="601 742 8890"
            />
          </div>

          <div className="pk-field">
            <label>Correo Oficial de Facturación</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => onUpdateField('email', e.target.value)}
              placeholder="facturacion@empresa.co"
            />
          </div>
        </div>
      </div>
    </div>

    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">⚖️ 3. Numeración DIAN, Garantía y Formato Predeterminado</div>
      </div>
      <div className="pk-card-body">
        <div className="pk-form-grid cols-1">
          <div className="pk-field">
            <label>Resolución de Numeración DIAN</label>
            <input
              value={form.dianResolution}
              onChange={(e) => onUpdateField('dianResolution', e.target.value)}
              placeholder="Resolución DIAN N° 1876... Prefijo FEVP del 1 al 50.000"
            />
          </div>

          <div className="pk-field">
            <label>Pie de Página / Condiciones de Garantía y Pago</label>
            <textarea
              rows={2}
              value={form.footerWarranty}
              onChange={(e) => onUpdateField('footerWarranty', e.target.value)}
              placeholder="Condiciones de garantía, políticas de cambio o cuentas bancarias para pago."
            />
          </div>

          <PkSimpleSelect
            label="Formato Predeterminado del Sistema al Imprimir"
            value={form.defaultFormat}
            onChange={onSelectDefaultFormat}
            options={PRINT_FORMAT_OPTIONS}
          />

          <div className="pk-form-actions">
            <button
              type="button"
              className="pk-btn pk-btn-outline"
              disabled={previewing}
              onClick={() => void onSamplePrint(canvasVariant)}
            >
              🖨️ Enviar Muestra al Motor de Impresión
            </button>
            <button type="submit" className="pk-btn pk-btn-primary" disabled={saving}>
              {saving ? 'Guardando...' : '💾 Guardar Membrete Empresarial'}
            </button>
          </div>
        </div>
      </div>
    </div>
  </form>
);
