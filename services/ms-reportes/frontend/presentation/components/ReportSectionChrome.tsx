import React from 'react';
import { PkSimpleSelect } from '@platform/ui-sdk';
import type { ReportSectionKey, ReportSectionMeta } from '../../domain/models';
import { ReportCircleIcon } from './ReportCircleIcon';

export interface ReportSectionChromeProps {
  activeMeta: ReportSectionMeta;
  enabledSections: ReportSectionMeta[];
  onBack: () => void;
  onSelectSection: (section: ReportSectionKey) => void;
  children: React.ReactNode;
}

export const ReportSectionChrome: React.FC<ReportSectionChromeProps> = ({
  activeMeta,
  enabledSections,
  onBack,
  onSelectSection,
  children,
}) => (
  <div className="pk-stack">
    <div
      className="pk-card"
      style={{
        padding: '10px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onBack}>
          ← Todos los Apartados ({enabledSections.length})
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ReportCircleIcon
            section={activeMeta.key}
            bg={activeMeta.accentBg}
            fg={activeMeta.accentFg}
            size={32}
          />
          <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--pk-navy)' }}>
            {activeMeta.shortTitle}
          </span>
        </div>
      </div>

      {enabledSections.length > 1 && (
        <div style={{ minWidth: 'min(100%, 250px)' }}>
          <PkSimpleSelect
            compact
            ariaLabel="Cambiar apartado de reporte"
            value={activeMeta.key}
            onChange={(next) => onSelectSection(next as ReportSectionKey)}
            options={enabledSections.map((s) => ({
              value: s.key,
              label: s.shortTitle,
              sublabel: s.category,
            }))}
          />
        </div>
      )}
    </div>

    {children}
  </div>
);
