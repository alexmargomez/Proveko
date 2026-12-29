import React from 'react';
import { ModuleGate, PkLiveHeader, PkTypeCards } from '@platform/ui-sdk';
import type { ImpresionesActions } from '../../application/actions';
import { STUDIO_VARIANT_CARDS } from '../../domain/rules';
import { BrandingForm } from '../components/BrandingForm';
import { LivePreviewPanel } from '../components/LivePreviewPanel';
import { useBrandingStudio } from '../hooks/useBrandingStudio';

export interface ImpresionesWorkspaceProps {
  readonly actions: ImpresionesActions;
}

export const ImpresionesWorkspace: React.FC<ImpresionesWorkspaceProps> = ({ actions }) => {
  const {
    form,
    canvasVariant,
    saving,
    previewing,
    previewData,
    updateField,
    handleSelectCanvasVariant,
    handleSelectDefaultFormat,
    handleSave,
    handleSamplePrint,
  } = useBrandingStudio(actions);

  return (
    <ModuleGate module="config_membretes">
      <div className="pk-stack">
        <PkLiveHeader
          title="Estudio Interactivo de Diseño Documental"
          liveLabel="Previsualización en vivo"
          subtitle="Configura identidad visual, color corporativo, resolución DIAN y experimenta en tiempo real el lienzo físico de cada documento."
          primaryActionLabel={saving ? 'Guardando...' : '💾 Guardar Membrete Oficial'}
          onPrimaryAction={() => void handleSave()}
          extraActions={
            <button
              type="button"
              className="pk-btn pk-btn-emerald"
              disabled={previewing}
              onClick={() => void handleSamplePrint(canvasVariant)}
            >
              🖨️ Probar Impresión Real ({previewData.canvasBadgeLabel})
            </button>
          }
        />

        <div className="pk-card">
          <div className="pk-card-body">
            <PkTypeCards
              label="Selecciona la Plantilla Activa en el Lienzo de Simulación"
              options={STUDIO_VARIANT_CARDS}
              value={canvasVariant}
              onChange={handleSelectCanvasVariant}
            />
          </div>
        </div>

        <div className="pk-grid-2" style={{ alignItems: 'start' }}>
          <BrandingForm
            form={form}
            safeColor={previewData.safeColor}
            canvasVariant={canvasVariant}
            saving={saving}
            previewing={previewing}
            onUpdateField={updateField}
            onSelectDefaultFormat={handleSelectDefaultFormat}
            onSamplePrint={handleSamplePrint}
            onSave={handleSave}
          />

          <LivePreviewPanel
            canvasVariant={canvasVariant}
            preview={previewData}
            previewing={previewing}
            onSamplePrint={handleSamplePrint}
          />
        </div>
      </div>
    </ModuleGate>
  );
};
