import React from 'react';
import { PkPrintButton } from '@platform/ui-sdk';

export interface ReportSectionActionsProps {
  canExportCsv: boolean;
  onRefresh: () => void;
  onExportCsv: () => void;
  printPayload: Record<string, unknown>;
  onOpenModule: () => void;
  openModuleLabel: string;
}

export const ReportSectionActions: React.FC<ReportSectionActionsProps> = ({
  canExportCsv,
  onRefresh,
  onExportCsv,
  printPayload,
  onOpenModule,
  openModuleLabel,
}) => (
  <div className="pk-row-actions">
    <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
      Actualizar
    </button>
    {canExportCsv && (
      <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onExportCsv}>
        Exportar CSV
      </button>
    )}
    <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
    <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
      {openModuleLabel}
    </button>
  </div>
);
