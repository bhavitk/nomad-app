'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchBackend } from '@/lib/apiClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faPen, faTrash, faSpinner, faCheck, faTimes, faShieldHalved } from '@fortawesome/free-solid-svg-icons';

interface User {
  id: string;
  email: string;
  name: string;
  is_admin: boolean;
  is_active: boolean;
  created_at: string;
}

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '0.8rem', fontWeight: 500,
  color: 'var(--text-secondary)', marginBottom: '6px',
};
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '9px 12px', fontSize: '0.875rem',
  borderRadius: '9px', boxSizing: 'border-box',
};

export default function AdminUsersPage() {
  const qc = useQueryClient();

  const [showCreate, setShowCreate] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [form, setForm] = useState({ email: '', name: '', password: '', is_admin: false });
  const [formError, setFormError] = useState<string | null>(null);

  /* ── data ── */
  const { data: users = [], isLoading } = useQuery<User[]>({
    queryKey: ['admin-users'],
    queryFn: () => fetchBackend('/api/admin/users'),
  });

  /* ── mutations ── */
  const createMut = useMutation({
    mutationFn: (body: object) => fetchBackend('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); setShowCreate(false); resetForm(); },
    onError: (e: unknown) => setFormError(e instanceof Error ? e.message : 'Error'),
  });

  const updateMut = useMutation({
    mutationFn: (body: object) => fetchBackend('/api/admin/users', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-users'] }); setEditUser(null); resetForm(); },
    onError: (e: unknown) => setFormError(e instanceof Error ? e.message : 'Error'),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => fetchBackend(`/api/admin/users?id=${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  const resetForm = () => { setForm({ email: '', name: '', password: '', is_admin: false }); setFormError(null); };

  const openEdit = (u: User) => {
    setEditUser(u);
    setForm({ email: u.email, name: u.name, password: '', is_admin: u.is_admin });
    setShowCreate(false);
    setFormError(null);
  };

  const handleSubmit = () => {
    if (!form.email) { setFormError('Email is required'); return; }
    if (editUser) {
      updateMut.mutate({ id: editUser.id, ...form });
    } else {
      if (!form.password) { setFormError('Password is required'); return; }
      createMut.mutate(form);
    }
  };

  const isPending = createMut.isPending || updateMut.isPending;

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 className="gradient-text" style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0, letterSpacing: '-0.025em' }}>
            Users
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '5px', fontSize: '0.875rem' }}>
            Manage user accounts and admin privileges.
          </p>
        </div>
        <button
          onClick={() => { setShowCreate(true); setEditUser(null); resetForm(); }}
          className="btn-primary"
          style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '9px 18px', fontSize: '0.875rem', marginTop: '4px' }}
        >
          <FontAwesomeIcon icon={faPlus} style={{ width: '12px' }} />
          New User
        </button>
      </div>

      {/* Create / Edit form */}
      {(showCreate || editUser) && (
        <div className="glass-card" style={{ padding: '28px', maxWidth: '520px', position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg,#7c3aed,#a855f7)' }} />
          <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: '0 0 20px', color: 'rgba(15,23,42,0.8)' }}>
            {editUser ? 'Edit User' : 'Create New User'}
          </h2>
          {formError && (
            <div style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: '8px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: '0.8125rem' }}>
              {formError}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={labelStyle}>Email *</label>
              <input type="email" className="glass-input" style={inputStyle} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="user@example.com" />
            </div>
            <div>
              <label style={labelStyle}>Display Name</label>
              <input type="text" className="glass-input" style={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Jane Doe" />
            </div>
            <div>
              <label style={labelStyle}>{editUser ? 'New Password (leave blank to keep)' : 'Password *'}</label>
              <input type="password" className="glass-input" style={inputStyle} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input type="checkbox" id="is_admin" checked={form.is_admin} onChange={(e) => setForm({ ...form, is_admin: e.target.checked })} style={{ width: '16px', height: '16px', accentColor: '#7c3aed', cursor: 'pointer' }} />
              <label htmlFor="is_admin" style={{ ...labelStyle, marginBottom: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <FontAwesomeIcon icon={faShieldHalved} style={{ width: '12px', color: '#a78bfa' }} />
                Administrator
              </label>
            </div>
            <div style={{ display: 'flex', gap: '10px', paddingTop: '8px' }}>
              <button onClick={handleSubmit} disabled={isPending} className="btn-primary" style={{ padding: '9px 20px', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '7px' }}>
                <FontAwesomeIcon icon={isPending ? faSpinner : faCheck} spin={isPending} style={{ width: '13px' }} />
                {editUser ? 'Save Changes' : 'Create User'}
              </button>
              <button onClick={() => { setShowCreate(false); setEditUser(null); resetForm(); }} className="btn-secondary" style={{ padding: '9px 20px', fontSize: '0.875rem' }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users table */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ padding: '48px', textAlign: 'center' }}>
            <FontAwesomeIcon icon={faSpinner} spin style={{ color: '#a855f7', width: '24px' }} />
          </div>
        ) : users.length === 0 ? (
          <div style={{ padding: '64px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            No users yet.
          </div>
        ) : (
          <table className="glass-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Admin</th>
                <th>Active</th>
                <th>Created</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '30px', height: '30px', borderRadius: '8px', background: 'linear-gradient(135deg,#7c3aed,#a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.68rem', fontWeight: 700, color: 'white', flexShrink: 0 }}>
                        {(u.name || u.email).slice(0, 2).toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                        {u.name || '—'}
                      </span>
                    </div>
                  </td>
                  <td style={{ fontFamily: 'var(--font-jbmono,monospace)', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{u.email}</td>
                  <td>
                    {u.is_admin
                      ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '3px 9px', borderRadius: '6px', fontSize: '0.75rem', background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)', color: '#a78bfa' }}><FontAwesomeIcon icon={faShieldHalved} style={{ width: '11px' }} />Admin</span>
                      : <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td>
                    <FontAwesomeIcon icon={u.is_active ? faCheck : faTimes} style={{ width: '14px', color: u.is_active ? '#10b981' : '#ef4444' }} />
                  </td>
                  <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                      <button onClick={() => openEdit(u)} title="Edit" style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid rgba(0,0,0,0.1)', background: 'rgba(0,0,0,0.04)', cursor: 'pointer', color: 'var(--text-secondary)', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <FontAwesomeIcon icon={faPen} style={{ width: '11px' }} />
                        Edit
                      </button>
                      <button
                        onClick={() => { if (confirm(`Delete user ${u.email}?`)) deleteMut.mutate(u.id); }}
                        title="Delete"
                        style={{ padding: '5px 10px', borderRadius: '6px', border: '1px solid rgba(239,68,68,0.2)', background: 'rgba(239,68,68,0.06)', cursor: 'pointer', color: '#f87171', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '5px' }}
                      >
                        <FontAwesomeIcon icon={faTrash} style={{ width: '11px' }} />
                        Delete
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
