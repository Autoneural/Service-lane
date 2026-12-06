import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { adminApi } from '../services/api';
import { useAdminAuth } from './auth';
import { Button, Field, inputClass } from './components/ui';

export const AdminLogin: React.FC = () => {
  const { user, ready, login } = useAdminAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [sendingCode, setSendingCode] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  if (ready && user) return <Navigate to="/admin" replace />;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setNotice('');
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

  const handleSendReset = async () => {
    if (!email.trim()) {
      setError('Enter your staff email address first.');
      return;
    }
    setError('');
    setNotice('');
    setSendingCode(true);
    try {
      const res = await adminApi.requestReset(email.trim());
      setCooldown(45);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send reset code');
    } finally {
      setSendingCode(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const res = await adminApi.resetPassword(email.trim(), otp.trim(), newPassword);
      setMode('login');
      setPassword('');
      setOtp('');
      setNewPassword('');
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F4] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            aria-label="Back to ServiceLane Home"
            className="flex items-center gap-2.5 group rounded-xl p-1 -ml-1 hover:bg-white/70 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-[#153F2D] flex items-center justify-center text-[#F5C542] group-hover:scale-[1.03] transition-transform">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <p className="font-bold text-[#17231C] group-hover:text-[#153F2D] transition-colors">ServiceLane</p>
              <p className="text-xs text-[#526258]">Operations & Admin Portal</p>
            </div>
          </Link>
          <Link to="/" className="inline-flex items-center gap-1 text-xs font-medium text-[#526258] hover:text-[#153F2D]">
            <ArrowLeft className="w-3.5 h-3.5" />
            Storefront
          </Link>
        </div>

        <div className="rounded-2xl bg-white border border-[#E5EAE3] p-6 sm:p-7 shadow-xs">
          {mode === 'login' ? (
            <>
              <h1 className="text-lg font-bold text-[#17231C]">Staff sign in</h1>
              <p className="text-xs text-[#526258] mt-1 mb-5">
                Sign in with your authorized staff credentials to manage orders, leads, and payments.
              </p>

              <form onSubmit={handleLogin} className="space-y-4" noValidate>
                <Field label="Staff Email" htmlFor="admin-email">
                  <input
                    id="admin-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className={inputClass}
                    required
                  />
                </Field>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="admin-password" className="text-xs font-semibold text-[#17231C]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError('');
                        setNotice('');
                      }}
                      className="text-xs font-semibold text-[#153F2D] hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className={`${inputClass} pr-10`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#526258] hover:text-[#17231C]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {notice && (
                  <p className="text-xs text-[#153F2D] bg-[#EAF2E9] border border-[#245B40]/20 rounded-xl p-3">
                    {notice}
                  </p>
                )}
                {error && (
                  <p role="alert" className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    {error}
                  </p>
                )}

                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? 'Signing in…' : 'Sign in to Admin'}
                </Button>
              </form>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setNotice('');
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#153F2D] hover:underline mb-3"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to sign in
              </button>
              <h1 className="text-lg font-bold text-[#17231C]">Reset staff password</h1>
              <p className="text-xs text-[#526258] mt-1 mb-5">
                Request a 6-digit verification code to your registered staff email.
              </p>

              <form onSubmit={handleResetSubmit} className="space-y-4" noValidate>
                <Field label="Staff Email" htmlFor="admin-reset-email">
                  <div className="flex gap-2">
                    <input
                      id="admin-reset-email"
                      type="email"
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@company.com"
                      className={`${inputClass} flex-1`}
                      required
                    />
                    <Button type="button" variant="secondary" disabled={sendingCode || cooldown > 0} onClick={handleSendReset}>
                      {sendingCode ? 'Sending…' : cooldown > 0 ? `${cooldown}s` : 'Send Code'}
                    </Button>
                  </div>
                </Field>

                <Field label="6-Digit Verification Code" htmlFor="admin-reset-otp">
                  <input
                    id="admin-reset-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit code"
                    className={`${inputClass} font-mono tabular-nums`}
                    required
                  />
                </Field>

                <Field label="New Password" htmlFor="admin-reset-pw" hint="Minimum 8 characters">
                  <input
                    id="admin-reset-pw"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className={inputClass}
                    minLength={8}
                    required
                  />
                </Field>

                {notice && (
                  <p className="text-xs text-[#153F2D] bg-[#EAF2E9] border border-[#245B40]/20 rounded-xl p-3">
                    {notice}
                  </p>
                )}
                {error && (
                  <p role="alert" className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    {error}
                  </p>
                )}

                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? 'Updating password…' : 'Reset Password'}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
