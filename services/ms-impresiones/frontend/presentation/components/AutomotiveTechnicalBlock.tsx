import React from 'react';

export interface AutomotiveTechnicalBlockProps {
  readonly safeColor: string;
}

export const AutomotiveTechnicalBlock: React.FC<AutomotiveTechnicalBlockProps> = ({ safeColor }) => (
  <div
    className="pk-grid-3"
    style={{
      background: '#eff6ff',
      border: `1.5px solid ${safeColor}`,
      borderRadius: 8,
      padding: '10px 12px',
      gap: 8,
      fontSize: 11.5,
    }}
  >
    <div>
      <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748b' }}>PLACA VEHÍCULO</div>
      <div
        style={{
          display: 'inline-block',
          marginTop: 2,
          background: '#facc15',
          color: '#0f172a',
          padding: '1px 8px',
          borderRadius: 4,
          border: '1.5px solid #0f172a',
          fontWeight: 900,
        }}
      >
        KLM-452
      </div>
    </div>
    <div>
      <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748b' }}>LÍNEA / MOTOR</div>
      <div style={{ fontWeight: 800, color: '#0f172a', marginTop: 2 }}>Toyota Hilux 2.8 4x4</div>
    </div>
    <div>
      <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748b' }}>ORDEN SERVICIO</div>
      <div style={{ fontWeight: 800, color: safeColor, marginTop: 2 }}>#OT-3041</div>
    </div>
    <div>
      <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748b' }}>KILOMETRAJE ACTUAL</div>
      <div style={{ fontWeight: 700, color: '#1e293b' }}>64.200 km</div>
    </div>
    <div>
      <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748b' }}>PRÓXIMO SERVICIO</div>
      <div style={{ fontWeight: 700, color: '#047857' }}>69.200 km</div>
    </div>
    <div>
      <div style={{ fontSize: 9.5, fontWeight: 800, color: '#64748b' }}>TÉCNICO LÍDER</div>
      <div style={{ fontWeight: 700, color: '#1e293b' }}>Jorge Iván Ríos</div>
    </div>
  </div>
);
