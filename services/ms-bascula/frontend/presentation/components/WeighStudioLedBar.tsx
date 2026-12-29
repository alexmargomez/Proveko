import React from 'react';
import { PkProcessNodes } from '@platform/ui-sdk';

export interface WeighStudioLedBarProps {
  readonly grossNumeric: number;
  readonly tareNumeric: number;
  readonly liveNetKg: number;
  readonly liveNetTons: string;
}

const MONO_FONT = "'JetBrains Mono', ui-monospace, monospace";

export const WeighStudioLedBar: React.FC<WeighStudioLedBarProps> = ({
  grossNumeric,
  tareNumeric,
  liveNetKg,
  liveNetTons,
}) => (
  <div
    style={{
      background: '#090d16',
      border: '1.5px solid #1e293b',
      borderRadius: 16,
      padding: '18px 22px',
      color: '#f8fafc',
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: 18,
      alignItems: 'center',
    }}
  >
    <div>
      <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', letterSpacing: '0.06em' }}>
        BRUTO EN PLATAFORMA
      </div>
      <div style={{ fontFamily: MONO_FONT, fontSize: 26, fontWeight: 900, color: '#38bdf8', marginTop: 4 }}>
        {grossNumeric.toLocaleString('es-CO')} KG
      </div>
    </div>
    <div>
      <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', letterSpacing: '0.06em' }}>
        TARA VEHÍCULO VACÍO
      </div>
      <div style={{ fontFamily: MONO_FONT, fontSize: 26, fontWeight: 900, color: '#fbbf24', marginTop: 4 }}>
        -{tareNumeric.toLocaleString('es-CO')} KG
      </div>
    </div>
    <div>
      <div style={{ fontSize: 11, fontWeight: 800, color: '#6ee7b7', letterSpacing: '0.06em' }}>
        PESO NETO DESTARADO
      </div>
      <div
        style={{
          fontFamily: MONO_FONT,
          fontSize: 30,
          fontWeight: 900,
          color: liveNetKg > 0 ? '#34d399' : '#f87171',
          textShadow: '0 0 18px rgba(52, 211, 153, 0.45)',
          marginTop: 4,
        }}
      >
        {liveNetKg.toLocaleString('es-CO')} KG ({liveNetTons} t)
      </div>
    </div>
    <div style={{ background: '#ffffff', borderRadius: 12, padding: '10px 14px' }}>
      <PkProcessNodes
        compact
        steps={[
          { step: 1, label: '1. Entrada Bruto', status: grossNumeric > 0 ? 'done' : 'active' },
          { step: 2, label: '2. Destare', status: liveNetKg > 0 ? 'done' : 'active' },
          { step: 3, label: '3. Tiquete Oficial', status: liveNetKg > 0 ? 'active' : 'pending' },
        ]}
      />
    </div>
  </div>
);
