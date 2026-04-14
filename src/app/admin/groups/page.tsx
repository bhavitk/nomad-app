'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchBackend } from '@/lib/apiClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlus, faPen, faTrash, faSpinner, faCheck,
  faUserGroup, faUserPlus, faUserMinus, faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';

interface Group { id: string; name: string; description: string; created_at: string; member_count?: number; }
interface User { id: string; email: string; name: string; }
interface Role { id: string; name: string; }

const labelStyle: React.CSSProperties = { display: 'block', fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '6px' };
const inputStyle: React.CSSProperties = { width: '100%', padding: '9px 12px', fontSize: '0.875rem', borderRadius: '9px', boxSizing: 'border-box' };

export default function AdminGroupsPage() {
  const qc = useQueryClient();

  const [showCreate, setShowCreate] = useState(false);
  const [editGroup, setEditGroup] = useState<Group | null>(null);
  const [managingGroup, setManagingGroup] = useState<Group | null>(null);
  const [form, setForm] = useState({ name: '', description: '' });
  const [formError, setFormError] = useState<string | null>(null);
  const [memberEmail, setMemberEmail] = useState('');
  const [roleId, setRoleId] = useState('');

  const { data: groups = [], isLoading } = useQuery<Group[]>({
    queryKey: ['admin-groups'],
    queryFn: () => fetchBackend<Group[]>('/api/admin/groups'),
  });

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ['admin-users'],
    queryFn: () => fetchBackend<User[]>('/api/admin/users'),
  });

  const { data: roles = [] } = useQuery<Role[]>({
    queryKey: ['admin-roles'],
    queryFn: () => fetchBackend<Role[]>('/api/admin/roles'),
  });

  // Group members for managing group
  const { data: groupDetail } = useQuery<{ members: User[]; roles: Role[] }>({
    queryKey: ['admin-group-detail', managingGroup?.id],
    queryFn: () => fetchBackend<{ members: User[]; roles: Role[] }>(`/api/admin/groups?id=${managingGroup!.id}`),
    enabled: !!managingGroup,
  });

  const createMut = useMutation({
    mutationFn: (body: object) => fetchBackend('/api/admin/groups', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-groups'] }); setShowCreate(false); resetForm(); },
    onError: (e: unknown) => setFormError(e instanceof Error ? e.message : 'Error'),
  });

  const updateMut = useMutation({
    mutationFn: (body: object) => fetchBackend('/api/admin/groups', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-groups'] }); setEditGroup(null); resetForm(); },
    onError: (e: unknown) => setFormError(e instanceof Error ? e.message : 'Error'),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => fetchBackend(`/api/admin/groups?id=${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-groups'] }),
  });

  const addMemberMut = useMutation({
    mutationFn: ({ groupId, userId }: { groupId: string; userId: string }) =>
      fetchBackend('/api/admin/groups', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: groupId, add_member: userId }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-group-detail', managingGroup?.id] }); setMemberEmail(''); },
  });

  const removeMemberMut = useMutation({
    mutationFn: ({ groupId, userId }: { groupId: string; userId: string }) =>
      fetchBackend('/api/admin/groups', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: groupId, remove_member: userId }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-group-detail', managingGroup?.id] }),
  });

  const addRoleMut = useMutation({
    mutationFn: ({ groupId, rId }: { groupId: string; rId: string }) =>
      fetchBackend('/api/admin/groups', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: groupId, add_role: rId }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-group-detail', managingGroup?.id] }); setRoleId(''); },
  });

  const removeRoleMut = useMutation({
    mutationFn: ({ groupId, rId }: { groupId: string; rId: string }) =>
      fetchBackend('/api/admin/groups', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: groupId, remove_role: rId }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-group-detail', managingGroup?.id] }),
  });

  const resetForm = () => { setForm({ name: '', description: '' }); setFormError(null); };
  const openEdit = (g: Group) => { setEditGroup(g); setForm({ name: g.name, description: g.description }); setShowCreate(false); setManagingGroup(null); setFormError(null); };
  const openManage = (g: Group) => { setManagingGroup(g); setEditGroup(null); setShowCreate(false); };

  const handleAddMember = () => {
    const u = users.find((x) => x.email === memberEmail || x.id === memberEmail);
    if (!u || !managingGroup) return;
    addMemberMut.mutate({ groupId: managingGroup.id, userId: u.id });
  };

  const handleAddRole = () => {
    if (!roleId || !managingGroup) return;
    addRoleMut.mutate({ groupId: managingGroup.id, rId: roleId });
  };

  const isPending = createMut.isPending || updateMut.isPending;

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 className="gradient-text" style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0, letterSpacing: '-0.025em' }}>Groups</h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '5px', fontSize: '0.875rem' }}>
            Manage groups, their members, and assigned roles.
          </p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setEditGroup(null); setManagingGroup(null); resetForm(); }}
          className="btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '9px 18px', fontSize: '0.875rem', marginTop: '4px' }}
        >
          <FontAwesomeIcon icon={faPlus} style={{ width: '12px' }} />
          New Group
        </button>
      </div>

      {/* Create / Edit form */}
      {(showCreate || editGroup) && (
        <div className="glass-card" style={{ padding: '28px', maxWidth: '520px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg,#7c3aed,#a855f7)' }} />
          <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: '0 0 20px', color: 'rgba(15,23,42,0.8)' }}>
            {editGroup ? 'Edit Group' : 'Create Group'}
          </h2>
          {formError && <div style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: '8px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: '0.8125rem' }}>{formError}</div>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={labelStyle}>Group Name *</label>
              <input type="text" className="glass-input" style={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ops-team" />
            </div>
            <div>
              <label style={labelStyle}>Description</label>
              <input type="text" className="glass-input" style={inputStyle} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Operations team with deploy access" />
            </div>
            <div style={{ display: 'flex', gap: '10px', paddingTop: '4px' }}>
              <button
                onClick={() => {
                  if (!form.name) { setFormError('Name is required'); return; }
                  if (editGroup) {
                    updateMut.mutate({ id: editGroup.id, ...form });
                  } else {
                    createMut.mutate(form);
                  }
                }}
                disabled={isPending} className="btn-primary" style={{ padding: '9px 20px', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '7px' }}
              >
                <FontAwesomeIcon icon={isPending ? faSpinner : faCheck} spin={isPending} style={{ width: '13px' }} />
                {editGroup ? 'Save' : 'Create'}
              </button>
              <button onClick={() => { setShowCreate(false); setEditGroup(null); resetForm(); }} className="btn-secondary" style={{ padding: '9px 20px', fontSize: '0.875rem' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Manage members/roles panel */}
      {managingGroup && (
        <div className="glass-card" style={{ padding: '28px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg,#7c3aed,#a855f7)' }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: 0, color: 'rgba(15,23,42,0.8)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FontAwesomeIcon icon={faUserGroup} style={{ width: '14px', color: '#a78bfa' }} />
              {managingGroup.name}
            </h2>
            <button onClick={() => setManagingGroup(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.78rem' }}>✕ Close</button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '28px' }}>
            {/* Members */}
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FontAwesomeIcon icon={faUserPlus} style={{ width: '11px' }} /> Members
              </div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <input
                  type="text" className="glass-input" placeholder="Email or user ID" value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  style={{ flex: 1, padding: '7px 10px', fontSize: '0.8rem', borderRadius: '7px' }}
                  list="user-emails"
                />
                <datalist id="user-emails">{users.map((u) => <option key={u.id} value={u.email} />)}</datalist>
                <button onClick={handleAddMember} className="btn-primary" style={{ padding: '7px 14px', fontSize: '0.8rem', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <FontAwesomeIcon icon={faUserPlus} style={{ width: '11px' }} /> Add
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {(groupDetail?.members ?? []).map((m) => (
                  <div key={m.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '8px', background: 'rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.07)' }}>
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-primary)' }}>{m.name || m.email}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{m.email}</div>
                    </div>
                    <button onClick={() => removeMemberMut.mutate({ groupId: managingGroup.id, userId: m.id })} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#f87171', padding: '4px 6px' }} title="Remove">
                      <FontAwesomeIcon icon={faUserMinus} style={{ width: '12px' }} />
                    </button>
                  </div>
                ))}
                {(groupDetail?.members ?? []).length === 0 && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', padding: '12px 0' }}>No members yet.</div>}
              </div>
            </div>

            {/* Roles */}
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FontAwesomeIcon icon={faShieldHalved} style={{ width: '11px' }} /> Assigned Roles
              </div>
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                <select
                  className="glass-input" value={roleId} onChange={(e) => setRoleId(e.target.value)}
                  style={{ flex: 1, padding: '7px 10px', fontSize: '0.8rem', borderRadius: '7px' }}
                >
                  <option value="">Select a role…</option>
                  {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
                <button onClick={handleAddRole} disabled={!roleId} className="btn-primary" style={{ padding: '7px 14px', fontSize: '0.8rem', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <FontAwesomeIcon icon={faPlus} style={{ width: '11px' }} /> Add
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {(groupDetail?.roles ?? []).map((r) => (
                  <div key={r.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', borderRadius: '8px', background: 'rgba(124,58,237,0.05)', border: '1px solid rgba(124,58,237,0.15)' }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 500, color: '#a78bfa' }}>
                      <FontAwesomeIcon icon={faShieldHalved} style={{ width: '11px', marginRight: '6px' }} />{r.name}
                    </span>
                    <button onClick={() => removeRoleMut.mutate({ groupId: managingGroup.id, rId: r.id })} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#f87171', padding: '4px 6px' }} title="Remove">
                      <FontAwesomeIcon icon={faTrash} style={{ width: '11px' }} />
                    </button>
                  </div>
                ))}
                {(groupDetail?.roles ?? []).length === 0 && <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', padding: '12px 0' }}>No roles assigned.</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Groups table */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ padding: '48px', textAlign: 'center' }}><FontAwesomeIcon icon={faSpinner} spin style={{ color: '#a855f7', width: '24px' }} /></div>
        ) : groups.length === 0 ? (
          <div style={{ padding: '64px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>No groups yet.</div>
        ) : (
          <table className="glass-table">
            <thead>
              <tr>
                <th>Group</th>
                <th>Description</th>
                <th>Members</th>
                <th>Created</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <FontAwesomeIcon icon={faUserGroup} style={{ width: '13px', color: '#a78bfa' }} />
                      </div>
                      <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>{g.name}</span>
                    </div>
                  </td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{g.description || '—'}</td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{g.member_count ?? '—'}</td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{new Date(g.created_at).toLocaleDateString()}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      <button onClick={() => openManage(g)} style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid rgba(124,58,237,0.2)', background: 'rgba(124,58,237,0.06)', cursor: 'pointer', color: '#a78bfa', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <FontAwesomeIcon icon={faUserPlus} style={{ width: '11px' }} /> Manage
                      </button>
                      <button onClick={() => openEdit(g)} style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid rgba(0,0,0,0.1)', background: 'rgba(0,0,0,0.04)', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <FontAwesomeIcon icon={faPen} style={{ width: '11px' }} /> Edit
                      </button>
                      <button
                        onClick={() => { if (confirm(`Delete group ${g.name}?`)) deleteMut.mutate(g.id); }}
                        style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.06)', cursor: 'pointer', color: '#f87171', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '5px' }}
                      >
                        <FontAwesomeIcon icon={faTrash} style={{ width: '11px' }} /> Delete
                      </button>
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
