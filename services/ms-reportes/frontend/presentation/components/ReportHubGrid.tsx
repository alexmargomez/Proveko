import React from 'react';
import { PkLiveHeader } from '@platform/ui-sdk';
import type { ReportSectionKey, ReportSectionMeta } from '../../domain/models';
import { ReportCircleIcon } from './ReportCircleIcon';

export interface ReportHubGridProps {
  enabledSections: ReportSectionMeta[];
  filteredSections: ReportSectionMeta[];
  categories: string[];
  categoryPill: string;
  search: string;
  onCategoryPillChange: (key: string) => void;
  onSearchChange: (val: string) => void;
  onRefresh: () => void;
  onSelectSection: (section: ReportSectionKey) => void;
}

export const ReportHubGrid: React.FC<ReportHubGridProps> = ({
  enabledSections,
  filteredSections,
  categories,
  categoryPill,
  search,
  onCategoryPillChange,
  onSearchChange,
  onRefresh,
  onSelectSection,
}) => (
  <div className="pk-stack">
    <PkLiveHeader
      title="Centro de Reportes por Área"
      subtitle="Ingresa al apartado específico de cada módulo habilitado en tu empresa para consultar métricas, filtrar fechas, exportar CSV o imprimir."
      pills={[
        { key: 'ALL', label: 'Todos los Apartados', count: enabledSections.length },
        ...categories.map((cat) => ({
          key: cat,
          label: cat,
          count: enabledSections.filter((s) => s.category === cat).length,
        })),
      ]}
      activePill={categoryPill}
      onPillChange={onCategoryPillChange}
      extraActions={
        <div className="pk-row-actions">
          <input
            className="pk-input"
            style={{ minWidth: 'min(100%, 230px)', minHeight: 38 }}
            placeholder="Buscar reporte (ventas, inventario, clientes...)"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
            Actualizar
          </button>
        </div>
      }
    />

    {filteredSections.length === 0 ? (
      <div className="pk-card">
        <div
          className="pk-card-body"
          style={{ textAlign: 'center', padding: 36, color: 'var(--pk-muted)' }}
        >
          {enabledSections.length === 0
            ? 'No tienes módulos operativos activos para generar reportes. Activa módulos como Facturación, Inventario o Clientes para habilitar sus reportes automáticamente.'
            : 'No se encontraron apartados de reportes que coincidan con tu búsqueda.'}
        </div>
      </div>
    ) : (
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 290px), 1fr))',
          gap: 16,
        }}
      >
        {filteredSections.map((sec) => (
          <div
            key={sec.key}
            role="button"
            tabIndex={0}
            onClick={() => onSelectSection(sec.key)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectSection(sec.key);
              }
            }}
            className="pk-card"
            style={{
              cursor: 'pointer',
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 14,
              transition: 'border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <ReportCircleIcon
                  section={sec.key}
                  bg={sec.accentBg}
                  fg={sec.accentFg}
                  size={44}
                />
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: 999,
                    background: sec.accentBg,
                    color: sec.accentFg,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {sec.metricBadge}
                </span>
              </div>

              <div>
                <div
                  style={{
                    fontSize: 15,
                    fontWeight: 800,
                    color: 'var(--pk-navy)',
                    marginBottom: 4,
                  }}
                >
                  {sec.title}
                </div>
                <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.45 }}>
                  {sec.description}
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 12,
                borderTop: '1px solid #f1f5f9',
                fontSize: 12,
                gap: 8,
              }}
            >
              <span style={{ color: 'var(--pk-muted)' }}>{sec.secondaryNote}</span>
              <span style={{ fontWeight: 800, color: 'var(--pk-primary)', flexShrink: 0 }}>
                Abrir →
              </span>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);
