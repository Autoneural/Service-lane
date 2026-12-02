import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Store, Loader2, AlertCircle } from 'lucide-react';
import { useAdminAuth } from './auth';
import { Button, Field, inputClass } from './components/ui';

export const AdminLogin: React.FC = () => {
  const { user, ready, login } = useAdminAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@servicelane.in');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (ready && user) return <Navigate to="/admin" replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F4] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-xl bg-[#153F2D] flex items-center justify-center text-[#F5C542]">
            <Store className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <p className="font-bold text-[#17231C]">ServiceLane</p>
            <p className="text-xs text-[#526258]">Admin Console</p>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E5EAE3] p-6 sm:p-7">
          <h1 className="text-lg font-bold text-[#17231C]">Sign in</h1>
          <p className="text-xs text-[#526258] mt-1 mb-5">
            Use your staff account to access orders, CRM and payments.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Field label="Email" htmlFor="admin-email">
              <input
                id="admin-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
                required
              />
            </Field>
            <Field label="Password" htmlFor="admin-password">
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
                required
              />
            </Field>

            {error && (
              <p role="alert" className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                {error}
              </p>
            )}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </div>

        <p className="text-[11px] text-[#7A8A80] mt-4 text-center">
          Test account: admin@servicelane.in · Admin@1234
        </p>
      </div>
    </div>
  );
};