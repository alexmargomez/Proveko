import React, { useEffect, useState } from 'react';
import { PkModal, PkSimpleSelect } from '@platform/ui-sdk';
import type { DocumentKindKey } from '../../domain/models';
import {
  DIAN_REJECTION_MESSAGES,
  DIAN_REJECTION_RULE_OPTIONS,
} from '../../domain/rules';

export interface DianRejectTarget {
  documentKind: DocumentKindKey;
  documentId: string;
  customerName: string;
}

export interface DianRejectModalProps {
  target: DianRejectTarget | null;
  busy: boolean;
  onClose: () => void;
  onConfirm: (
    documentKind: DocumentKindKey,
    documentId: string,
    rejectionCode: string,
    rejectionMessage: string
  ) => void;
}

export const DianRejectModal: React.FC<DianRejectModalProps> = ({
  target,
  busy,
  onClose,
  onConfirm,
}) => {
  const [ruleCode, setRuleCode] = useState('DIAN-RUT-04');
  const [customMsg, setCustomMsg] = useState(DIAN_REJECTION_MESSAGES['DIAN-RUT-04']);

  useEffect(() => {
    if (target) {
      setRuleCode('DIAN-RUT-04');
      setCustomMsg(DIAN_REJECTION_MESSAGES['DIAN-RUT-04']);
    }
  }, [target]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    onConfirm(
      target.documentKind,
      target.documentId,
      ruleCode,
      customMsg.trim() || DIAN_REJECTION_MESSAGES[ruleCode]
    );
    onClose();
  };

  return (
    <PkModal
      open={Boolean(target)}
      title={`⚠️ Simular Regla de Rechazo DIAN — ${target?.documentId || ''}`}
      onClose={onClose}
      maxWidth={560}
    >
      <form onSubmit={handleSubmit} className="pk-stack">
        <p style={{ margin: 0, fontSize: 13, color: '#334155', lineHeight: 1.5 }}>
          Al registrar un rechazo de validación previa DIAN sobre{' '}
          <strong>{target?.customerName}</strong>, el documento quedará desbloqueado
          automáticamente para que puedas corregir sus datos y retransmitirlo sin perder
          el consecutivo.
        </p>
        <PkSimpleSelect
          label="Regla de Validación DIAN Observada"
          value={ruleCode}
          onChange={(code) => {
            setRuleCode(code);
            if (DIAN_REJECTION_MESSAGES[code]) {
              setCustomMsg(DIAN_REJECTION_MESSAGES[code]);
            }
          }}
          searchable={false}
          options={DIAN_REJECTION_RULE_OPTIONS}
        />
        <div className="pk-field">
          <label>Detalle Técnico de Subsanación</label>
          <input
            value={customMsg}
            onChange={(e) => setCustomMsg(e.target.value)}
            required
          />
        </div>
        <div className="pk-row-actions" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-danger" disabled={busy}>
            Registrar Rechazo y Habilitar Edición
          </button>
        </div>
      </form>
    </PkModal>
  );
};
