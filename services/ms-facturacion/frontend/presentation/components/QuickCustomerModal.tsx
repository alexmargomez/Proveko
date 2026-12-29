import React, { useState } from 'react';
import { PkModal, PkSimpleSelect, useToast } from '@platform/ui-sdk';
import type { QuickCustomerInput } from '../../domain/models';

export interface QuickCustomerModalProps {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onSubmit: (input: QuickCustomerInput) => Promise<boolean>;
}

export const QuickCustomerModal: React.FC<QuickCustomerModalProps> = ({
  open,
  busy,
  onClose,
  onSubmit,
}) => {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [nit, setNit] = useState('');
  const [docType, setDocType] = useState('NIT');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Bogotá D.C.');
  const [address, setAddress] = useState('');
  const [creditLimit, setCreditLimit] = useState('5000000');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !nit.trim()) {
      toast('El nombre o razón social y el documento/NIT son obligatorios');
      return;
    }
    const ok = await onSubmit({
      name: name.trim(),
      nit: nit.trim(),
      docType,
      phone: phone.trim(),
      email: email.trim(),
      city: city.trim(),
      address: address.trim(),
      creditLimit: Math.max(0, Number(creditLimit || 0)),
    });
    if (ok) {
      setName('');
      setNit('');
      setPhone('');
      setEmail('');
      setAddress('');
    }
  };

  return (
    <PkModal
      open={open}
      title="👤 Registro Rápido de Cliente Comercial"
      onClose={onClose}
      maxWidth={700}
    >
      <form onSubmit={(e) => void handleSubmit(e)}>
        <div className="pk-form-grid cols-2">
          <PkSimpleSelect
            label="Tipo Documento"
            value={docType}
            onChange={setDocType}
            options={[
              { value: 'NIT', label: 'NIT Empresarial' },
              { value: 'CC', label: 'Cédula de Ciudadanía' },
              { value: 'CE', label: 'Cédula de Extranjería' },
            ]}
          />
          <div className="pk-field">
            <label>NIT / Documento *</label>
            <input
              value={nit}
              onChange={(e) => setNit(e.target.value)}
              placeholder="Ej: 901.482.110-3"
              required
            />
          </div>
          <div className="pk-field pk-col-span-full">
            <label>Razón Social o Nombre Completo *</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Comercializadora del Norte S.A.S."
              required
            />
          </div>
          <div className="pk-field">
            <label>Teléfono / WhatsApp</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="310 555 0192"
            />
          </div>
          <div className="pk-field">
            <label>Correo Facturación Electrónica</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="recepcionfe@empresa.co"
            />
          </div>
          <div className="pk-field">
            <label>Ciudad</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} />
          </div>
          <div className="pk-field">
            <label>Cupo de Crédito Autorizado ($)</label>
            <input
              type="number"
              min={0}
              value={creditLimit}
              onChange={(e) => setCreditLimit(e.target.value)}
            />
          </div>
          <div className="pk-field pk-col-span-full">
            <label>Dirección Comercial</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Cra. 15 # 93-40 Of. 302"
            />
          </div>
          <div className="pk-form-actions">
            <button
              type="button"
              className="pk-btn pk-btn-outline"
              onClick={onClose}
              disabled={busy}
            >
              Cancelar
            </button>
            <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
              {busy ? 'Guardando...' : 'Guardar Cliente'}
            </button>
          </div>
        </div>
      </form>
    </PkModal>
  );
};
