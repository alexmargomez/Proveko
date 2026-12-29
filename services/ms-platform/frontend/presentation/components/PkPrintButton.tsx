import React, { useState } from 'react';
import { useLicensing, useNavigation } from '../context/Contexts';

export const PkPrintButton: React.FC<{
  label?: string;
  payload: Record<string, unknown>;
  variant?: 'primary' | 'outline';
  hide80mm?: boolean;
}> = ({ label = 'Imprimir', payload, variant = 'outline', hide80mm = false }) => {
  const { hasPrintCapability } = useLicensing();
  const { requestPrintDocument } = useNavigation();
  const [printingMode, setPrintingMode] = useState<'default' | '80mm' | null>(null);

  if (!hasPrintCapability) return null;

  const rawVariant = String(payload.layout_variant || payload.layoutVariant || payload.format || '')
    .trim()
    .toLowerCase();
  const isAlready80mm = rawVariant === 'tirilla_80mm';

  const handlePrint = async (mode: 'default' | '80mm') => {
    if (printingMode) return;
    setPrintingMode(mode);
    try {
      const effectivePayload =
        mode === '80mm'
          ? { ...payload, layout_variant: 'tirilla_80mm', layoutVariant: 'tirilla_80mm' }
          : payload;
      await requestPrintDocument(effectivePayload);
    } finally {
      setPrintingMode(null);
    }
  };

  const btnVariantClass = variant === 'primary' ? 'pk-btn-primary' : 'pk-btn-outline';

  if (isAlready80mm || hide80mm) {
    return (
      <button
        type="button"
        disabled={Boolean(printingMode)}
        className={`pk-btn pk-btn-sm ${btnVariantClass}`}
        onClick={() => void handlePrint('default')}
      >
        {printingMode ? 'Generando...' : label}
      </button>
    );
  }

  return (
    <span className="pk-print-split">
      <button
        type="button"
        disabled={Boolean(printingMode)}
        className={`pk-btn pk-btn-sm ${btnVariantClass}`}
        onClick={() => void handlePrint('default')}
      >
        {printingMode === 'default' ? 'Generando...' : label}
      </button>
      <button
        type="button"
        disabled={Boolean(printingMode)}
        className={`pk-btn pk-btn-sm ${btnVariantClass} pk-print-80mm-btn`}
        title="Imprimir en tirilla POS 80mm"
        onClick={() => void handlePrint('80mm')}
      >
        {printingMode === '80mm' ? '...' : '80mm'}
      </button>
    </span>
  );
};
