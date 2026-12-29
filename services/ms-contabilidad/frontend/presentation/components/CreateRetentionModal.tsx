import React, { useMemo, useState } from 'react';
import { PkAutoCodeInput, PkModal, PkSimpleSelect, formatCop } from '@platform/ui-sdk';
import {
  RETENTION_CONCEPT_PRESETS,
  type CreateRetentionInput,
  type DaneMunicipality,
  type RemoteCustomer,
} from '../../domain/models';
import { computeClientNitDv, computeLiveRetainedAmount } from '../../domain/rules';

interface CreateRetentionModalProps {
  open: boolean;
  todayYM: string;
  nextRetentionCode: string;
  daneMunicipalities: DaneMunicipality[];
  customers: RemoteCustomer[];
  busy: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateRetentionInput) => Promise<void>;
}

export const CreateRetentionModal: React.FC<CreateRetentionModalProps> = ({
  open,
  todayYM,
  nextRetentionCode,
  daneMunicipalities,
  customers,
  busy,
  onClose,
  onSubmit,
}) => {
  const [presetKey, setPresetKey] = useState(RETENTION_CONCEPT_PRESETS[0].key);
  const [taxKind, setTaxKind] = useState(RETENTION_CONCEPT_PRESETS[0].taxKind);
  const [conceptCode, setConceptCode] = useState(RETENTION_CONCEPT_PRESETS[0].conceptCode);
  const [conceptName, setConceptName] = useState(RETENTION_CONCEPT_PRESETS[0].conceptName);
  const [ratePct, setRatePct] = useState(String(RETENTION_CONCEPT_PRESETS[0].ratePct));
  const [customerId, setCustomerId] = useState('');
  const [thirdPartyName, setThirdPartyName] = useState('');
  const [thirdPartyNit, setThirdPartyNit] = useState('');
  const [daneCode, setDaneCode] = useState(daneMunicipalities[0]?.code || '11001');
  const [periodYm, setPeriodYm] = useState(todayYM);
  const [baseAmount, setBaseAmount] = useState('');
  const [autoPostPuc, setAutoPostPuc] = useState(true);

  const handleSelectPreset = (key: string) => {
    setPresetKey(key);
    const found = RETENTION_CONCEPT_PRESETS.find((p) => p.key === key);
    if (found) {
      setTaxKind(found.taxKind);
      setConceptCode(found.conceptCode);
      setConceptName(found.conceptName);
      setRatePct(String(found.ratePct));
    }
  };

  const handleSelectCustomer = (id: string) => {
    setCustomerId(id);
    const c = customers.find((item) => item.id === id);
    if (c) {
      setThirdPartyName(c.name);
      setThirdPartyNit(c.nit);
    }
  };

  const liveNitPreview = useMemo(() => computeClientNitDv(thirdPartyNit), [thirdPartyNit]);
  const liveRetainedAmount = useMemo(
    () => computeLiveRetainedAmount(baseAmount, ratePct),
    [baseAmount, ratePct]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const baseNum = Number(baseAmount || 0);
    const rateNum = Number(ratePct || 0);
    if (!thirdPartyName.trim() || !thirdPartyNit.trim() || baseNum <= 0 || rateNum <= 0) {
      return;
    }
    await onSubmit({
      taxKind,
      conceptCode,
      conceptName: conceptName.trim(),
      thirdPartyName: thirdPartyName.trim(),
      thirdPartyNit: thirdPartyNit.trim(),
      daneCode,
      periodYm,
      baseAmount: baseNum,
      ratePct: rateNum,
      autoPostPuc,
    });
    setBaseAmount('');
    onClose();
  };

  return (
    <PkModal
      open={open}
      title="Liquidar y Causar Retención Tributaria (Retefuente / ReteICA)"
      onClose={onClose}
      maxWidth={720}
    >
      <form onSubmit={handleSubmit} className="pk-form-grid cols-2">
        <PkAutoCodeInput label="Consecutivo Oficial" value={nextRetentionCode} />
        <div className="pk-field">
          <label>Periodo Fiscal (AAAA-MM) *</label>
          <input type="month" required value={periodYm} onChange={(e) => setPeriodYm(e.target.value)} />
        </div>

        <div className="pk-col-span-full">
          <PkSimpleSelect
            label="Plantilla de Concepto Tributario y Tarifa *"
            value={presetKey}
            onChange={handleSelectPreset}
            options={RETENTION_CONCEPT_PRESETS.map((p) => ({
              value: p.key,
              label: `[${p.taxKind} · Cpto ${p.conceptCode}] ${p.conceptName}`,
            }))}
          />
        </div>

        {customers.length > 0 && (
          <div className="pk-col-span-full">
            <PkSimpleSelect
              label="Cargar Tercero desde Directorio (Opcional)"
              value={customerId}
              onChange={handleSelectCustomer}
              allowClear
              placeholder="Seleccionar tercero registrado..."
              options={customers.map((c) => ({
                value: c.id,
                label: `${c.name} (${c.nit})`,
              }))}
            />
          </div>
        )}

        <div className="pk-field">
          <label>Razón Social o Nombre del Tercero *</label>
          <input
            required
            value={thirdPartyName}
            onChange={(e) => setThirdPartyName(e.target.value)}
            placeholder="Ej: Consultores Tributarios S.A.S."
          />
        </div>

        <div className="pk-field">
          <label>
            NIT / Documento *{' '}
            {liveNitPreview.dv && (
              <span style={{ color: 'var(--pk-emerald)', fontWeight: 700 }}>
                (DV Módulo 11: -{liveNitPreview.dv})
              </span>
            )}
          </label>
          <input
            required
            value={thirdPartyNit}
            onChange={(e) => setThirdPartyNit(e.target.value)}
            placeholder="Ej: 900456789"
          />
        </div>

        <PkSimpleSelect
          label="Municipio DANE DIVIPOLA *"
          value={daneCode}
          onChange={setDaneCode}
          searchable
          options={daneMunicipalities.map((m) => ({
            value: m.code,
            label: `${m.code} — ${m.name} (${m.department})`,
          }))}
        />

        <div className="pk-field">
          <label>Tarifa Aplicada (%) *</label>
          <input
            type="number"
            step="0.001"
            min="0.01"
            max="100"
            required
            value={ratePct}
            onChange={(e) => setRatePct(e.target.value)}
          />
        </div>

        <div className="pk-field">
          <label>Base Gravable sujeta a Retención (COP) *</label>
          <input
            type="number"
            step="1"
            min="1"
            required
            value={baseAmount}
            onChange={(e) => setBaseAmount(e.target.value)}
            placeholder="Ej: 2500000"
          />
        </div>

        <div className="pk-field">
          <label>Valor Retenido Calculado</label>
          <input readOnly value={formatCop(liveRetainedAmount)} />
        </div>

        <div className="pk-field pk-col-span-full">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={autoPostPuc}
              onChange={(e) => setAutoPostPuc(e.target.checked)}
            />
            <span>
              Causar automáticamente asiento compuesto en el PUC (Gasto Débito vs Pasivo Retención 2365/2368 y Cuenta por Pagar 2335)
            </span>
          </label>
        </div>

        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            Guardar Retención
          </button>
        </div>
      </form>
    </PkModal>
  );
};
