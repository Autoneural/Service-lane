import React, { useCallback, useEffect, useState } from 'react';
import { Plus, ShieldCheck } from 'lucide-react';
import { adminApi } from '../../services/api';
import { useAdminAuth } from '../auth';
import type { AdminUser } from '../adminTypes';
import { ROLE_LABELS } from '../adminTypes';
import { Badge, Button, ErrorState, Field, PageHeader, PageLoader, Panel, PanelHeader, inputClass } from '../components/ui';

const ROLES = ['owner', 'admin', 'manager', 'support'] as const;

const ROLE_HINTS: Record<string, string> = {
  owner: 'Full access including billing and team management.',
  admin: 'Everything except adding or removing users.',
  manager: 'Orders, CRM, refunds and catalogue pricing.',
  support: 'Read-only on orders and customers; can work leads and tasks.',
};

export const AdminTeamPage: React.FC = () => {
  const { user: currentUser } = useAdminAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<(typeof ROLES)[number]>('support');
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);

  const isOwner = currentUser?.role === 'owner';

  const load = useCallback(() => {
    setError('');
    adminApi
      .get<{ users: AdminUser[] }>('/admin/auth/users')
      .then((result) => setUsers(result.users))
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load team'));
  }, []);

  useEffect(load, [load, reload]);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.post('/admin/auth/users', {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      setShowForm(false);
      setName('');
      setEmail('');
      setPassword('');
      setReload((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create user');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (target: AdminUser) => {
    setSaving(true);
    try {
      await adminApi.patch(`/admin/auth/users/${target.id}`, { isActive: !target.isActive });
      setReload((n) => n + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update user');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Team"
        subtitle="Staff accounts that can sign in to the admin console."
        actions={
          isOwner && (
            <Button onClick={() => setShowForm((v) => !v)}>
              <Plus className="w-4 h-4" />
              Add member
            </Button>
          )
        }
      />

      {error && <ErrorState message={error} onRetry={() => setReload((n) => n + 1)} />}

      {showForm && (
        <Panel>
          <PanelHeader title="New team member" />
          <form onSubmit={createUser} className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Full name" htmlFor="tm-name">
              <input id="tm-name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} required />
            </Field>
            <Field label="Email" htmlFor="tm-email">
              <input
                id="tm-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Password" htmlFor="tm-password" hint="At least 8 characters.">
              <input
                id="tm-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                minLength={8}
                required
              />
            </Field>
            <Field label="Role" htmlFor="tm-role" hint={ROLE_HINTS[role]}>
              <select
                id="tm-role"
                value={role}
                onChange={(e) => setRole(e.target.value as (typeof ROLES)[number])}
                className={inputClass}
              >
                {ROLES.map((value) => (
                  <option key={value} value={value}>
                    {ROLE_LABELS[value]}
                  </option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Creating…' : 'Create account'}
              </Button>
            </div>
          </form>
        </Panel>
      )}

      <Panel>
        {!users.length && !error && <PageLoader />}
        <div className="divide-y divide-[#E5EAE3]">
          {users.map((member) => (
            <div key={member.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#EAF2E9] text-[#153F2D] flex items-center justify-center text-sm font-bold">
                  {member.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#17231C]">
                    {member.name}
                    {member.id === currentUser?.id && (
                      <span className="text-[11px] text-[#7A8A80] font-normal"> (you)</span>
                    )}
                  </p>
                  <p className="text-[11px] text-[#7A8A80]">{member.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Badge
                  className={
                    member.role === 'owner'
                      ? 'bg-[#153F2D] text-white border-[#153F2D]'
                      : 'bg-gray-50 text-gray-600 border-gray-200'
                  }
                >
                  {ROLE_LABELS[member.role] ?? member.role}
                </Badge>
                {member.lastLoginAt && (
                  <span className="text-[11px] text-[#9AA79F] tabular-nums">
                    last sign-in {new Date(member.lastLoginAt).toLocaleDateString('en-IN')}
                  </span>
                )}
                <Badge className={member.isActive === false ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}>
                  {member.isActive === false ? 'Disabled' : 'Active'}
                </Badge>
                {isOwner && member.id !== currentUser?.id && (
                  <Button variant="secondary" className="px-3 py-1.5 text-xs" disabled={saving} onClick={() => toggleActive(member)}>
                    {member.isActive === false ? 'Enable' : 'Disable'}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <div className="rounded-2xl border border-[#E5EAE3] bg-white p-5 flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-[#153F2D] shrink-0 mt-0.5" />
        <div className="text-xs text-[#526258] space-y-1">
          {ROLES.map((value) => (
            <p key={value}>
              <strong className="text-[#17231C]">{ROLE_LABELS[value]}</strong> — {ROLE_HINTS[value]}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
};