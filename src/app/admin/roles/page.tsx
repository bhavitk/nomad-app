'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchBackend } from '@/lib/apiClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faPen, faTrash, faSpinner, faCheck,
  faShieldHalved, faLock, faUnlock, faGlobe,
} from '@fortawesome/free-solid-svg-icons';

interface Permission {
  id: string;
  action: string;
  effect: 'allow' | 'deny';
  namespaces: string[];
  job_patterns: string[];
  denied_jobs: string[];
}

interface Role {
  id: string;
  name: string;
  description: string;
  is_everyone: boolean;
  created_at: string;
  permissions?: Permission[];
}

const ACTIONS = [
  'job:read', 'job:submit', 'job:stop', 'job:purge', 'job:edit', 'admin:*',
];

const labelStyle: React.CSSProperties = { display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' };
const inputStyle: React.CSSProperties = { width: '100%', padding: '9px 12px', fontSize: '0.875rem', borderRadius: '9px', boxSizing: 'border-box' };

const emptyPerm = (): Omit<Permission, 'id'> => ({
  action: 'job:read',
  effect: 'allow',
  namespaces: [],
  job_patterns: [],
  denied_jobs: [],
});

export default function AdminRolesPage() {
  const qc = useQueryClient();

  const [showCreate, setShowCreate] = useState(false);
  const [editRole, setEditRole] = useState<Role | null>(null);
  const [managingRole, setManagingRole] = useState<Role | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [newPerm, setNewPerm] = useState(emptyPerm());

  /* ── data ── */
  const { data: roles = [], isLoading } = useQuery<Role[]>({
    queryKey: ['admin-roles'],
    queryFn: () => fetchBackend<Role[]>('/api/admin/roles'),
  });

  const { data: roleDetail } = useQuery<Role>({
    queryKey: ['admin-role-detail', managingRole?.id],
    queryFn: () => fetchBackend<Role>(`/api/admin/roles?id=${managingRole!.id}`),
    enabled: !!managingRole,
  });

  /* ── mutations ── */
  const createMut = useMutation({
    mutationFn: (body: object) => fetchBackend('/api/admin/roles', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-roles'] }); setShowCreate(false); resetForm(); },
    onError: (e: unknown) => setFormError(e instanceof Error ? e.message : 'Error'),
  });

  const updateMut = useMutation({
    mutationFn: (body: object) => fetchBackend('/api/admin/roles', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-roles'] }); setEditRole(null); resetForm(); },
    onError: (e: unknown) => setFormError(e instanceof Error ? e.message : 'Error'),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => fetchBackend(`/api/admin/roles?id=${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-roles'] }),
  });

  const addPermMut = useMutation({
    mutationFn: ({ roleId, perm }: { roleId: string; perm: object }) =>
      fetchBackend('/api/admin/roles', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: roleId, add_permission: perm }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-role-detail', managingRole?.id] }); setNewPerm(emptyPerm()); },
  });

  const removePermMut = useMutation({
    mutationFn: ({ roleId, permId }: { roleId: string; permId: string }) =>
      fetchBackend('/api/admin/roles', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: roleId, remove_permission: permId }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-role-detail', managingRole?.id] }),
  });

  const resetForm = () => { setForm({ name: '', description: '' }); setFormError(null); };
  const openEdit = (r: Role) => { setEditRole(r); setForm({ name: r.name, description: r.description }); setShowCreate(false); setManagingRole(null); setFormError(null); };
  const openManage = (r: Role) => { setManagingRole(r); setEditRole(null); setShowCreate(false); };

  const isPending = createMut.isPending || updateMut.isPending;

  const parsePatterns = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

  const handleAddPerm = () => {
    if (!managingRole) return;
    addPermMut.mutate({ roleId: managingRole.id, perm: newPerm });
  };

  const effectColor = (effect: 'allow' | 'deny') =>
    effect === 'allow' ? '#10b981' : '#ef4444';

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 className="gradient-text" style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0, letterSpacing: '-0.025em' }}>Roles</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '5px', fontSize: '0.875rem' }}>
            Define roles and attach fine-grained permissions (allow/deny, namespaces, job patterns).
          </p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setEditRole(null); setManagingRole(null); resetForm(); }}
          className="btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '9px 18px', fontSize: '0.875rem', marginTop: '4px' }}
        >
          <FontAwesomeIcon icon={faPlus} style={{ width: '12px' }} />
          New Role
        </button>
      </div>

      {/* Create / Edit form */}
      {(showCreate || editRole) && (
        <div className="glass-card" style={{ padding: '28px', maxWidth: '520px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg,#7c3aed,#a855f7)' }} />
          <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: '0 0 20px', color: 'rgba(15,23,42,0.8)' }}>
            {editRole ? 'Edit Role' : 'Create Role'}
          </h2>
          {formError && <div style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: '8px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: '0.8125rem' }}>{formError}</div>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Role Name *</label>
              <input type="text" className="glass-input" style={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="deploy-team" />
            </div>
            <div>
              <label style={labelStyle}>Description</label>
              <input type="text" className="glass-input" style={inputStyle} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Can deploy jobs in production namespace" />
            </div>
            <div style={{ display: 'flex', gap: '10px', paddingTop: '4px' }}>
              <button
                onClick={() => {
                  if (!form.name) { setFormError('Name is required'); return; }
                  if (editRole) {
                    updateMut.mutate({ id: editRole.id, ...form });
                  } else {
                    createMut.mutate(form);
                  }
                }}
                disabled={isPending} className="btn-primary" style={{ padding: '9px 20px', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '7px' }}
              >
                <FontAwesomeIcon icon={isPending ? faSpinner : faCheck} spin={isPending} style={{ width: '13px' }} />
                {editRole ? 'Save' : 'Create'}
              </button>
              <button onClick={() => { setShowCreate(false); setEditRole(null); resetForm(); }} className="btn-secondary" style={{ padding: '9px 20px', fontSize: '0.875rem' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Manage permissions panel */}
      {managingRole && (
        <div className="glass-card" style={{ padding: '28px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg,#7c3aed,#a855f7)' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
            <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: 0, color: 'rgba(15,23,42,0.8)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FontAwesomeIcon icon={faShieldHalved} style={{ width: '14px', color: '#a78bfa' }} />
              {managingRole.name} — Permissions
            </h2>
            <button onClick={() => setManagingRole(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.78rem' }}>✕ Close</button>
          </div>

          {/* Add permission form */}
          <div style={{ padding: '20px', borderRadius: '10px', background: 'rgba(0,0,0,0.02)', border: '1px solid rgba(0,0,0,0.07)', marginBottom: '20px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: '16px' }}>
              Add Permission Rule
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px', marginBottom: '12px' }}>
              <div>
                <label style={labelStyle}>Action</label>
                <select
                  className="glass-input" style={{ ...inputStyle, padding: '8px 10px' }}
                  value={newPerm.action}
                  onChange={(e) => setNewPerm({ ...newPerm, action: e.target.value })}
                >
                  {ACTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
                  <option value="*">* (wildcard)</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Effect</label>
                <select
                  className="glass-input" style={{ ...inputStyle, padding: '8px 10px' }}
                  value={newPerm.effect}
                  onChange={(e) => setNewPerm({ ...newPerm, effect: e.target.value as 'allow' | 'deny' })}
                >
                  <option value="allow">Allow</option>
                  <option value="deny">Deny</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Namespaces (comma-sep, * = all)</label>
                <input
                  type="text" className="glass-input" style={{ ...inputStyle, padding: '8px 10px' }}
                  placeholder="*, production, staging"
                  value={newPerm.namespaces.join(', ')}
                  onChange={(e) => setNewPerm({ ...newPerm, namespaces: parsePatterns(e.target.value) })}
                />
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={labelStyle}>Allowed Job Patterns (comma-sep glob)</label>
                <input
                  type="text" className="glass-input" style={{ ...inputStyle, padding: '8px 10px' }}
                  placeholder="web-*, api-service"
                  value={newPerm.job_patterns.join(', ')}
                  onChange={(e) => setNewPerm({ ...newPerm, job_patterns: parsePatterns(e.target.value) })}
                />
              </div>
              <div>
                <label style={labelStyle}>Denied Job Patterns (comma-sep glob)</label>
                <input
                  type="text" className="glass-input" style={{ ...inputStyle, padding: '8px 10px' }}
                  placeholder="secret-*, internal-*"
                  value={newPerm.denied_jobs.join(', ')}
                  onChange={(e) => setNewPerm({ ...newPerm, denied_jobs: parsePatterns(e.target.value) })}
                />
              </div>
            </div>
            <button
              onClick={handleAddPerm}
              disabled={addPermMut.isPending}
              className="btn-primary"
              style={{ padding: '8px 18px', fontSize: '0.84rem', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <FontAwesomeIcon icon={addPermMut.isPending ? faSpinner : faPlus} spin={addPermMut.isPending} style={{ width: '12px' }} />
              Add Rule
            </button>
          </div>

          {/* Existing permissions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {(roleDetail?.permissions ?? []).length === 0 && (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
                No permissions yet. Add a rule above.
              </div>
            )}
            {(roleDetail?.permissions ?? []).map((p) => (
              <div key={p.id} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '14px 16px', borderRadius: '10px', background: p.effect === 'allow' ? 'rgba(16,185,129,0.04)' : 'rgba(239,68,68,0.04)', border: `1px solid ${p.effect === 'allow' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)'}` }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <FontAwesomeIcon
                      icon={p.effect === 'allow' ? faUnlock : faLock}
                      style={{ width: '13px', color: effectColor(p.effect) }}
                    />
                    <span style={{ fontWeight: 600, fontSize: '0.875rem', color: effectColor(p.effect) }}>
                      {p.effect.toUpperCase()}
                    </span>
                    <span style={{ fontFamily: 'var(--font-jbmono,monospace)', fontSize: '0.82rem', padding: '2px 8px', borderRadius: '5px', background: 'rgba(124,58,237,0.08)', color: '#a78bfa', border: '1px solid rgba(124,58,237,0.15)' }}>
                      {p.action}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', paddingLeft: '23px' }}>
                    {(p.namespaces ?? []).length > 0 && (
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <FontAwesomeIcon icon={faGlobe} style={{ width: '10px' }} />
                        ns: {p.namespaces.join(', ')}
                      </span>
                    )}
                    {(p.job_patterns ?? []).length > 0 && (
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        jobs: {p.job_patterns.join(', ')}
                      </span>
                    )}
                    {(p.denied_jobs ?? []).length > 0 && (
                      <span style={{ fontSize: '0.76rem', color: '#f87171' }}>
                        blocked: {p.denied_jobs.join(', ')}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => removePermMut.mutate({ roleId: managingRole.id, permId: p.id })}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(15,23,42,0.3)', padding: '4px 6px', flexShrink: 0 }}
                  title="Remove"
                >
                  <FontAwesomeIcon icon={faTrash} style={{ width: '13px' }} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Roles table */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ padding: '48px', textAlign: 'center' }}><FontAwesomeIcon icon={faSpinner} spin style={{ color: '#a855f7', width: '24px' }} /></div>
        ) : roles.length === 0 ? (
          <div style={{ padding: '64px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>No roles yet.</div>
        ) : (
          <table className="glass-table">
            <thead>
              <tr>
                <th>Role</th>
                <th>Description</th>
                <th>Type</th>
                <th>Created</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <FontAwesomeIcon icon={faShieldHalved} style={{ width: '13px', color: '#a78bfa' }} />
                      </div>
                      <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>{r.name}</span>
                    </div>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{r.description || '—'}</td>
                  <td>
                    {r.is_everyone
                      ? <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '5px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: '#10b981' }}>Everyone</span>
                      : <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Custom</span>}
                  </td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(r.created_at).toLocaleDateString()}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      <button onClick={() => openManage(r)} style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid rgba(124,58,237,0.2)', background: 'rgba(124,58,237,0.06)', cursor: 'pointer', color: '#a78bfa', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <FontAwesomeIcon icon={faShieldHalved} style={{ width: '11px' }} /> Permissions
                      </button>
                      {!r.is_everyone && (
                        <>
                          <button onClick={() => openEdit(r)} style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid rgba(0,0,0,0.1)', background: 'rgba(0,0,0,0.04)', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <FontAwesomeIcon icon={faPen} style={{ width: '11px' }} /> Edit
                          </button>
                          <button
                            onClick={() => { if (confirm(`Delete role ${r.name}?`)) deleteMut.mutate(r.id); }}
                            style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.06)', cursor: 'pointer', color: '#f87171', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '5px' }}
                          >
                            <FontAwesomeIcon icon={faTrash} style={{ width: '11px' }} /> Delete
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
