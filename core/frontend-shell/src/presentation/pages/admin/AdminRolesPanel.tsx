import React, { useMemo, useState } from 'react';
import { PkConfirmModal, PkModal } from '@platform/ui-sdk';
import type { PermissionItem, PlatformRoleItem } from '../../../domain/adminModels';
import { AdminSwitch } from './AdminSwitch';

interface AdminRolesPanelProps {
  readonly roles: readonly PlatformRoleItem[];
  readonly permissions: readonly PermissionItem[];
  readonly selectedRoleKey: string;
  readonly draftRole: PlatformRoleItem | null;
  readonly canManageRoles: boolean;
  readonly busy: boolean;
  readonly onSelectRole: (role: PlatformRoleItem) => void;
  readonly onUpdateDraftRole: (next: PlatformRoleItem) => void;
  readonly onSaveDraftRole: (role: PlatformRoleItem) => void;
  readonly onCreateRole: (payload: { roleKey: string; displayName: string; description: string }) => Promise<void>;
  readonly onDeleteRole: (role: PlatformRoleItem) => Promise<void>;
}

export const AdminRolesPanel: React.FC<AdminRolesPanelProps> = ({
  roles,
  permissions,
  selectedRoleKey,
  draftRole,
  canManageRoles,
  busy,
  onSelectRole,
  onUpdateDraftRole,
  onSaveDraftRole,
  onCreateRole,
  onDeleteRole,
}) => {
  const [permSearch, setPermSearch] = useState('');
  const [showNewRoleModal, setShowNewRoleModal] = useState(false);
  const [newRoleForm, setNewRoleForm] = useState({ roleKey: '', displayName: '', description: '' });
  const [deleteRoleTarget, setDeleteRoleTarget] = useState<PlatformRoleItem | null>(null);

  const groupedPermissions = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    const groups: Record<string, PermissionItem[]> = {};
    for (const p of permissions) {
      if (q && !p.label.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q) && !p.key.toLowerCase().includes(q)) {
        continue;
      }
      if (!groups[p.category]) groups[p.category] = [];
      groups[p.category].push(p);
    }
    return groups;
  }, [permissions, permSearch]);

  const togglePerm = (permKey: string) => {
    if (!draftRole || draftRole.roleKey === 'superadmin' || !canManageRoles) return;
    const has = draftRole.permissions.includes(permKey);
    const next = has ? draftRole.permissions.filter((p) => p !== permKey) : [...draftRole.permissions, permKey];
    onUpdateDraftRole({ ...draftRole, permissions: next });
  };

  const toggleCategoryAll = (list: PermissionItem[], enable: boolean) => {
    if (!draftRole || draftRole.roleKey === 'superadmin' || !canManageRoles) return;
    const catKeys = new Set(list.map((s) => s.key));
    const next = enable
      ? Array.from(new Set([...draftRole.permissions, ...list.map((s) => s.key)]))
      : draftRole.permissions.filter((k) => !catKeys.has(k));
    onUpdateDraftRole({ ...draftRole, permissions: next });
  };

  return (
    <div className="pk-split-layout">
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">Roles Internos ({roles.length})</div>
          {canManageRoles && (
            <button type="button" className="pk-btn pk-btn-primary pk-btn-sm" onClick={() => setShowNewRoleModal(true)}>
              + Crear Rol
            </button>
          )}
        </div>
        <div className="pk-card-body" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 7 }}>
          {roles.map((r) => (
            <button
              key={r.roleKey}
              type="button"
              className={`pk-entity-item ${selectedRoleKey === r.roleKey ? 'active' : ''}`}
              onClick={() => onSelectRole(r)}
            >
              <div className="pk-row-between">
                <strong style={{ fontSize: 13.5, color: 'var(--pk-navy)' }}>{r.displayName}</strong>
                <span className={`pk-badge ${r.permissions.includes('*') ? 'pk-badge-amber' : 'pk-badge-blue'}`}>
                  {r.permissions.includes('*') ? 'TOTAL (*)' : `${r.permissions.length} switches`}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--pk-muted)', marginTop: 3 }}>
                <code>{r.roleKey}</code> {r.isSystem ? '· Base del sistema' : '· Personalizado'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {draftRole && (
        <div className="pk-card">
          <div className="pk-card-head">
            <div>
              <div className="pk-card-title" style={{ fontSize: 16 }}>
                {draftRole.displayName} <code style={{ fontSize: 12, fontWeight: 500 }}>({draftRole.roleKey})</code>
              </div>
              <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 2 }}>{draftRole.description}</div>
            </div>
            {canManageRoles && (
              <div className="pk-row-actions">
                {!draftRole.isSystem && (
                  <button type="button" className="pk-btn pk-btn-danger pk-btn-sm" onClick={() => setDeleteRoleTarget(draftRole)}>
                    Eliminar Rol
                  </button>
                )}
                <button type="button" className="pk-btn pk-btn-primary" disabled={busy} onClick={() => onSaveDraftRole(draftRole)}>
                  {busy ? 'Guardando...' : 'Guardar Cambios del Rol'}
                </button>
              </div>
            )}
          </div>

          <div className="pk-card-body pk-stack">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                padding: '12px 16px',
                background: '#f8fafc',
                borderRadius: 10,
                border: '1px solid var(--pk-border)',
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 22 }}>
                <AdminSwitch
                  checked={draftRole.requireMfa}
                  disabled={!canManageRoles}
                  tone="amber"
                  onChange={(next) => onUpdateDraftRole({ ...draftRole, requireMfa: next })}
                  label="Exigir 2FA (TOTP) obligatorio al iniciar sesión"
                />
                <AdminSwitch
                  checked={draftRole.requireDataReason}
                  disabled={!canManageRoles}
                  onChange={(next) => onUpdateDraftRole({ ...draftRole, requireDataReason: next })}
                  label="Exigir motivo/ticket obligatorio para ver o exportar datos de clientes"
                />
              </div>
              <div className="pk-field" style={{ flex: '1 1 200px', minWidth: 0 }}>
                <input placeholder="Filtrar permisos..." value={permSearch} onChange={(e) => setPermSearch(e.target.value)} />
              </div>
            </div>

            {Object.entries(groupedPermissions).map(([category, list]) => {
              const locked = draftRole.roleKey === 'superadmin' || !canManageRoles;
              const allActive = list.every((s) => draftRole.permissions.includes('*') || draftRole.permissions.includes(s.key));
              return (
                <div key={category} className="pk-card" style={{ boxShadow: 'none' }}>
                  <div className="pk-card-head" style={{ padding: '10px 14px' }}>
                    <div className="pk-card-title" style={{ fontSize: 13.5 }}>{category}</div>
                    {!locked && (
                      <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => toggleCategoryAll(list, !allActive)}>
                        {allActive ? 'Desactivar Categoría' : 'Activar Toda la Categoría'}
                      </button>
                    )}
                  </div>
                  <div className="pk-card-body" style={{ padding: 12 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: 10 }}>
                      {list.map((spec) => {
                        const checked = draftRole.permissions.includes('*') || draftRole.permissions.includes(spec.key);
                        return (
                          <div
                            key={spec.key}
                            style={{
                              padding: '11px 13px',
                              borderRadius: 9,
                              border: checked ? '1px solid #93c5fd' : '1px solid var(--pk-border)',
                              background: checked ? '#f8fbff' : '#ffffff',
                              display: 'flex',
                              alignItems: 'flex-start',
                              justifyContent: 'space-between',
                              gap: 10,
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--pk-navy)', display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                <span>{spec.label}</span>
                                {spec.sensitive && <span className="pk-badge pk-badge-amber">Sensible</span>}
                              </div>
                              <div style={{ fontSize: 11.5, color: 'var(--pk-muted)', marginTop: 3, lineHeight: 1.4 }}>{spec.description}</div>
                              <code style={{ fontSize: 10.5, color: '#64748b' }}>{spec.key}</code>
                            </div>
                            <AdminSwitch checked={checked} disabled={locked} tone="emerald" onChange={() => togglePerm(spec.key)} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <PkModal open={showNewRoleModal} title="Crear Nuevo Rol Personalizado de Plataforma" onClose={() => setShowNewRoleModal(false)} maxWidth={480}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void onCreateRole(newRoleForm).then(() => {
              setShowNewRoleModal(false);
              setNewRoleForm({ roleKey: '', displayName: '', description: '' });
            });
          }}
          className="pk-stack"
        >
          <div className="pk-field">
            <label>Clave Técnica del Rol</label>
            <input required value={newRoleForm.roleKey} onChange={(e) => setNewRoleForm({ ...newRoleForm, roleKey: e.target.value })} placeholder="ej: lider_implantacion" />
          </div>
          <div className="pk-field">
            <label>Nombre Visible</label>
            <input required value={newRoleForm.displayName} onChange={(e) => setNewRoleForm({ ...newRoleForm, displayName: e.target.value })} placeholder="Ej. Líder de Implantación" />
          </div>
          <div className="pk-field">
            <label>Descripción de Responsabilidades</label>
            <input value={newRoleForm.description} onChange={(e) => setNewRoleForm({ ...newRoleForm, description: e.target.value })} placeholder="Alcance operativo del rol..." />
          </div>
          <div className="pk-form-actions">
            <button type="button" className="pk-btn pk-btn-outline" onClick={() => setShowNewRoleModal(false)}>Cancelar</button>
            <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>Crear Rol</button>
          </div>
        </form>
      </PkModal>

      <PkConfirmModal
        open={Boolean(deleteRoleTarget)}
        title="Eliminar Rol de Plataforma"
        message={`¿Confirmas eliminar el rol personalizado "${deleteRoleTarget?.displayName || ''}"?`}
        confirmLabel="Eliminar Rol"
        busy={busy}
        onCancel={() => setDeleteRoleTarget(null)}
        onConfirm={() => {
          if (!deleteRoleTarget) return;
          void onDeleteRole(deleteRoleTarget).then(() => setDeleteRoleTarget(null));
        }}
      />
    </div>
  );
};
