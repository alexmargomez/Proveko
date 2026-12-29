import React from 'react';
import type { ScaleTicket } from '../../domain/models';

export interface ScaleLedPanelProps {
  readonly activeLedTicket: ScaleTicket | null;
  readonly nextTicketCode: string;
  readonly dualSignatureEnabled: boolean;
  readonly ledGross: number;
  readonly ledTare: number;
  readonly ledNet: number;
  readonly totalTons: string;
  readonly totalTickets: number;
  readonly totalNetDispatchedKg: number;
  readonly onOpenWeighStudio: () => void;
}

const MONO_FONT = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

export const ScaleLedPanel: React.FC<ScaleLedPanelProps> = ({
  activeLedTicket,
  nextTicketCode,
  dualSignatureEnabled,
  ledGross,
  ledTare,
  ledNet,
  totalTons,
  totalTickets,
  totalNetDispatchedKg,
  onOpenWeighStudio,
}) => (
  <div
    style={{
      background: 'linear-gradient(145deg, #090d16 0%, #0f172a 65%, #111827 100%)',
      border: '1.5px solid #1e293b',
      borderRadius: 18,
      padding: '20px 24px',
      color: '#f8fafc',
      boxShadow: '0 14px 32px rgba(2, 6, 23, 0.35), inset 0 1px 0 rgba(255,255,255,0.07)',
      display: 'flex',
      flexDirection: 'column',
      gap: 16,
    }}
  >
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        flexWrap: 'wrap',
        borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
        paddingBottom: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            padding: '4px 11px',
            borderRadius: 999,
            background: 'rgba(16, 185, 129, 0.14)',
            border: '1px solid rgba(52, 211, 153, 0.4)',
            color: '#34d399',
            fontSize: 11.5,
            fontWeight: 800,
            letterSpacing: '0.04em',
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 999,
              background: '#10b981',
              boxShadow: '0 0 10px #10b981',
            }}
          />
          PLATAFORMA ESTABLE · CELDAS DIGITALES ZERO-DRIFT
        </span>
        <span style={{ fontSize: 12.5, color: '#94a3b8', fontWeight: 600 }}>
          {activeLedTicket
            ? `Lectura Tiquete #TIQ-${activeLedTicket.id} · Placa ${activeLedTicket.plate} · ${activeLedTicket.cargoDesc}`
            : `Próximo consecutivo en cabina: ${nextTicketCode}`}
        </span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {dualSignatureEnabled && (
          <span className="pk-badge pk-badge-emerald">✍️ Doble Firma Activa</span>
        )}
        <button
          type="button"
          className="pk-btn pk-btn-emerald pk-btn-sm"
          onClick={onOpenWeighStudio}
        >
          ⚖️ Capturar Nuevo Destare
        </button>
      </div>
    </div>

    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 16,
      }}
    >
      <div style={{ background: '#05080f', border: '1px solid #1e293b', borderRadius: 12, padding: '14px 18px' }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', letterSpacing: '0.08em' }}>
          PESO BRUTO ENTRADA
        </div>
        <div
          style={{
            fontFamily: MONO_FONT,
            fontSize: 29,
            fontWeight: 900,
            color: '#38bdf8',
            textShadow: '0 0 16px rgba(56, 189, 248, 0.35)',
            fontVariantNumeric: 'tabular-nums',
            marginTop: 6,
          }}
        >
          {ledGross.toLocaleString('es-CO')} <span style={{ fontSize: 14, color: '#7dd3fc' }}>KG</span>
        </div>
        <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 4 }}>
          Equivalente: {(ledGross / 1000).toFixed(2)} toneladas brutas
        </div>
      </div>

      <div style={{ background: '#05080f', border: '1px solid #1e293b', borderRadius: 12, padding: '14px 18px' }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', letterSpacing: '0.08em' }}>
          PESO TARA VEHICULAR
        </div>
        <div
          style={{
            fontFamily: MONO_FONT,
            fontSize: 29,
            fontWeight: 900,
            color: '#fbbf24',
            textShadow: '0 0 16px rgba(251, 191, 36, 0.3)',
            fontVariantNumeric: 'tabular-nums',
            marginTop: 6,
          }}
        >
          {ledTare.toLocaleString('es-CO')} <span style={{ fontSize: 14, color: '#fcd34d' }}>KG</span>
        </div>
        <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 4 }}>
          Equivalente: {(ledTare / 1000).toFixed(2)} toneladas vacío
        </div>
      </div>

      <div
        style={{
          background: 'linear-gradient(180deg, #04130e 0%, #05080f 100%)',
          border: '1.5px solid rgba(16, 185, 129, 0.5)',
          borderRadius: 12,
          padding: '14px 18px',
          boxShadow: 'inset 0 0 24px rgba(16, 185, 129, 0.08)',
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 800, color: '#6ee7b7', letterSpacing: '0.08em' }}>
          PESO NETO CERTIFICADO
        </div>
        <div
          style={{
            fontFamily: MONO_FONT,
            fontSize: 31,
            fontWeight: 900,
            color: '#34d399',
            textShadow: '0 0 20px rgba(52, 211, 153, 0.5)',
            fontVariantNumeric: 'tabular-nums',
            marginTop: 6,
          }}
        >
          {ledNet.toLocaleString('es-CO')} <span style={{ fontSize: 14, color: '#6ee7b7' }}>KG</span>
        </div>
        <div style={{ fontSize: 12, color: '#a7f3d0', fontWeight: 700, marginTop: 4 }}>
          {(ledNet / 1000).toFixed(3)} Toneladas Métricas Netas
        </div>
      </div>

      <div
        style={{
          background: '#05080f',
          border: '1px solid #1e293b',
          borderRadius: 12,
          padding: '14px 18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 800, color: '#94a3b8', letterSpacing: '0.08em' }}>
          ACUMULADO TURNO / PLANTA
        </div>
        <div style={{ fontFamily: MONO_FONT, fontSize: 24, fontWeight: 900, color: '#f8fafc', marginTop: 6 }}>
          {totalTons} <span style={{ fontSize: 13, color: '#94a3b8' }}>TON</span>
        </div>
        <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>
          {totalTickets} tiquetes · {totalNetDispatchedKg.toLocaleString('es-CO')} kg totales
        </div>
      </div>
    </div>
  </div>
);
