import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, KeyRound, Loader2, Mail, PackageSearch } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SeoHead } from '../components/SeoHead';
import { BRAND_LOGO_URL } from '../data/media';
import { customerApi } from '../services/api';
import { isValidEmail, isValidIndianMobile } from '../utils/marketplace';

interface LoginPageProps {
  mode?: 'login' | 'signup' | 'forgot';
}

export const LoginPage: React.FC<LoginPageProps> = ({ mode = 'login' }) => {
  const { user, applyCustomerSession, addToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawRedirect = searchParams.get('redirect') ?? '';
  const redirectTo = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/account';

  const [view, setView] = useState<'login' | 'signup' | 'forgot'>(mode);
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');

  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setView(mode);
    setError('');
    setNotice('');
    setOtpSent(false);
    setOtp('');
  }, [mode]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const switchView = (next: 'login' | 'signup' | 'forgot') => {
    setView(next);
    setError('');
    setNotice('');
    setOtpSent(false);
    setOtp('');
  };

  const handleRequestOtp = async (purpose: 'login' | 'signup' | 'reset') => {
    const targetEmail = email.trim();
    if (!isValidEmail(targetEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setNotice('');
    setSendingOtp(true);
    try {
      const res = await customerApi.requestOtp(targetEmail, purpose);
      setOtpSent(true);
      setCooldown(45);
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send verification code.');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setNotice('');

    if (loginMethod === 'password') {
      if (!identifier.trim() || !password) {
        setError('Enter your email or mobile number and password.');
        return;
      }
      setSubmitting(true);
      try {
        const bundle = await customerApi.loginWithPassword(identifier.trim(), password);
        applyCustomerSession(bundle);
        navigate(redirectTo, { replace: true });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Sign in failed.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit verification code sent to your email.');
      return;
    }
    setSubmitting(true);
    try {
      const bundle = await customerApi.loginWithOtp(email.trim(), otp.trim());
      applyCustomerSession(bundle);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidIndianMobile(mobile)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please request and enter the 6-digit email verification code.');
      return;
    }

    setSubmitting(true);
    try {
      const bundle = await customerApi.signup({
        name: name.trim(),
        mobile: mobile.trim(),
        email: email.trim(),
        password,
        otp: otp.trim(),
      });
      applyCustomerSession(bundle, {
        title: `Welcome, ${bundle.customer.name}`,
        description: 'Your ServiceLane account has been verified and created.',
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Enter the 6-digit reset code sent to your email.');
      return;
    }
    if (password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await customerApi.resetPassword({
        email: email.trim(),
        otp: otp.trim(),
        newPassword: password,
      });
      addToast('Password updated', res.message, 'success');
      setIdentifier(email.trim());
      setPassword('');
      setLoginMethod('password');
      switchView('login');
      setNotice('Password updated. Sign in with your new password.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <SeoHead
        title={view === 'signup' ? 'Create Account' : view === 'forgot' ? 'Reset Password' : 'Sign In'}
        description="Sign in or create a ServiceLane customer account to manage bookings, saved addresses, and custom project quotes."
        canonicalPath={view === 'signup' ? '/signup' : view === 'forgot' ? '/forgot-password' : '/login'}
        noIndex
      />
      <div className="rounded-3xl bg-white border border-[#E5EAE3] p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="text-center space-y-2">
          <Link
            to="/"
            aria-label="ServiceLane Home"
            className="inline-flex justify-center mx-auto rounded-xl p-1.5 hover:bg-[#F7F8F4] active:scale-[0.98] transition-all"
          >
            <img src={BRAND_LOGO_URL} alt="ServiceLane" className="h-10 object-contain" />
          </Link>
          <h1 className="font-display text-2xl font-bold text-[#17231C]">
            {view === 'login' && 'Sign In to ServiceLane'}
            {view === 'signup' && 'Create Your Account'}
            {view === 'forgot' && 'Reset Your Password'}
          </h1>
          <p className="text-xs text-[#526258]">
            {view === 'forgot'
              ? 'We will email a 6-digit verification code so you can set a new password.'
              : 'Access your bookings, custom quote requests, and saved addresses.'}
          </p>
        </div>

        {view !== 'forgot' ? (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F7F8F4] border border-[#E5EAE3]">
            <button
              type="button"
              onClick={() => switchView('login')}
              className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                view === 'login' ? 'bg-white text-[#153F2D] shadow-xs' : 'text-[#526258]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchView('signup')}
              className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                view === 'signup' ? 'bg-white text-[#153F2D] shadow-xs' : 'text-[#526258]'
              }`}
            >
              Sign Up
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => switchView('login')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#153F2D] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </button>
        )}

        {view === 'login' && (
          <>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('password');
                  setError('');
                  setNotice('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  loginMethod === 'password' ? 'bg-[#EAF2E9] text-[#153F2D]' : 'text-[#526258] hover:bg-[#F7F8F4]'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Password</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('otp');
                  setError('');
                  setNotice('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  loginMethod === 'otp' ? 'bg-[#EAF2E9] text-[#153F2D]' : 'text-[#526258] hover:bg-[#F7F8F4]'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email OTP</span>
              </button>
            </div>

            <form onSubmit={handleLogin} noValidate className="space-y-4">
              {loginMethod === 'password' ? (
                <>
                  <div>
                    <label htmlFor="auth-identifier" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                      Email or Mobile Number *
                    </label>
                    <input
                      id="auth-identifier"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="you@example.com or 10-digit mobile"
                      className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="auth-password" className="block text-xs font-semibold text-[#17231C]">
                        Password *
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          if (identifier.includes('@')) setEmail(identifier.trim());
                          switchView('forgot');
                        }}
                        className="text-xs font-semibold text-[#153F2D] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <input
                      id="auth-password"
                      type="password"
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label htmlFor="auth-otp-email" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                      Email Address *
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="auth-otp-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="flex-1 rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                      />
                      <button
                        type="button"
                        disabled={sendingOtp || cooldown > 0}
                        onClick={() => handleRequestOtp('login')}
                        className="px-3.5 py-2.5 rounded-xl bg-[#EAF2E9] text-[#153F2D] text-xs font-semibold hover:bg-[#153F2D] hover:text-white transition-colors whitespace-nowrap disabled:opacity-60"
                      >
                        {sendingOtp ? 'Sending…' : cooldown > 0 ? `Resend (${cooldown}s)` : otpSent ? 'Resend Code' : 'Send Code'}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="auth-login-otp" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                      6-Digit Email Code *
                    </label>
                    <input
                      id="auth-login-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      placeholder="Enter 6-digit code"
                      className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#17231C]"
                    />
                  </div>
                </>
              )}

              {notice && (
                <p className="text-xs text-[#153F2D] bg-[#EAF2E9] border border-[#245B40]/20 rounded-xl p-3">
                  {notice}
                </p>
              )}
              {error && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#153F2D] text-white font-semibold text-sm hover:bg-[#245B40] transition-colors disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{submitting ? 'Signing in…' : 'Sign In'}</span>
                {!submitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          </>
        )}

        {view === 'signup' && (
          <form onSubmit={handleSignup} noValidate className="space-y-4">
            <div>
              <label htmlFor="signup-name" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                Full Name *
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
              />
            </div>

            <div>
              <label htmlFor="signup-mobile" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                Mobile Number *
              </label>
              <input
                id="signup-mobile"
                type="tel"
                autoComplete="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile number"
                className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                Email Address *
              </label>
              <div className="flex gap-2">
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="flex-1 rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                />
                <button
                  type="button"
                  disabled={sendingOtp || cooldown > 0}
                  onClick={() => handleRequestOtp('signup')}
                  className="px-3.5 py-2.5 rounded-xl bg-[#EAF2E9] text-[#153F2D] text-xs font-semibold hover:bg-[#153F2D] hover:text-white transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  {sendingOtp ? 'Sending…' : cooldown > 0 ? `Resend (${cooldown}s)` : otpSent ? 'Resend Code' : 'Verify Email'}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="signup-otp" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                Email Verification Code *
              </label>
              <input
                id="signup-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit code"
                className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#17231C]"
              />
            </div>

            <div>
              <label htmlFor="signup-password" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                Create Password *
              </label>
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
              />
            </div>

            {notice && (
              <p className="text-xs text-[#153F2D] bg-[#EAF2E9] border border-[#245B40]/20 rounded-xl p-3">
                {notice}
              </p>
            )}
            {error && (
              <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#153F2D] text-white font-semibold text-sm hover:bg-[#245B40] transition-colors disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Creating account…' : 'Create Account'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        )}

        {view === 'forgot' && (
          <form onSubmit={handleResetPassword} noValidate className="space-y-4">
            <div>
              <label htmlFor="reset-email" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                Registered Email Address *
              </label>
              <div className="flex gap-2">
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="flex-1 rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
                />
                <button
                  type="button"
                  disabled={sendingOtp || cooldown > 0}
                  onClick={() => handleRequestOtp('reset')}
                  className="px-3.5 py-2.5 rounded-xl bg-[#EAF2E9] text-[#153F2D] text-xs font-semibold hover:bg-[#153F2D] hover:text-white transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  {sendingOtp ? 'Sending…' : cooldown > 0 ? `Resend (${cooldown}s)` : otpSent ? 'Resend Code' : 'Send Code'}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reset-otp" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                6-Digit Reset Code *
              </label>
              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit code"
                className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#17231C]"
              />
            </div>

            <div>
              <label htmlFor="reset-password" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                New Password *
              </label>
              <input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
              />
            </div>

            {notice && (
              <p className="text-xs text-[#153F2D] bg-[#EAF2E9] border border-[#245B40]/20 rounded-xl p-3">
                {notice}
              </p>
            )}
            {error && (
              <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#153F2D] text-white font-semibold text-sm hover:bg-[#245B40] transition-colors disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitting ? 'Updating password…' : 'Reset Password'}</span>
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        )}

        <div className="pt-3 border-t border-[#E5EAE3] flex flex-wrap items-center justify-between gap-2 text-xs">
          <Link to="/track" className="inline-flex items-center gap-1.5 font-semibold text-[#153F2D] hover:underline">
            <PackageSearch className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Track a booking</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link to="/my-bookings" className="font-medium text-[#526258] hover:text-[#153F2D] hover:underline">
              My Bookings
            </Link>
            <span className="text-[#E5EAE3]" aria-hidden="true">|</span>
            <Link to="/admin/login" className="font-medium text-[#526258] hover:text-[#153F2D] hover:underline">
              Staff Login →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
