import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Smartphone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_LOGO_URL } from '../data/media';
import { isValidEmail, isValidIndianMobile } from '../utils/marketplace';

interface LoginPageProps {
  mode?: 'login' | 'signup';
}

export const LoginPage: React.FC<LoginPageProps> = ({ mode = 'login' }) => {
  const { loginDemoUser } = useApp();
  const navigate = useNavigate();

  const [authTab, setAuthTab] = useState<'login' | 'signup'>(mode);
  const [authMethod, setAuthMethod] = useState<'otp' | 'password'>('otp');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState('');

  const handleSendDemoOtp = () => {
    if (!isValidIndianMobile(mobile)) {
      setError('Enter a valid 10-digit mobile number to receive a demo OTP.');
      return;
    }
    setError('');
    setOtpSent(true);
    setOtpCode('123456');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (authTab === 'signup' && name.trim().length < 2) {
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
    if (authMethod === 'password' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (authMethod === 'otp' && otpCode.trim().length < 4) {
      setError('Please click "Send Demo OTP" and enter the 6-digit demo code.');
      return;
    }

    setError('');
    loginDemoUser({
      name: name.trim() || email.split('@')[0],
      mobile: mobile.trim(),
      email: email.trim(),
    });
    navigate('/account');
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-12 sm:py-16">
      <div className="rounded-3xl bg-white border border-[#E5EAE3] p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="text-center space-y-2">
          <img src={BRAND_LOGO_URL} alt="ServiceLane" className="h-10 mx-auto object-contain" />
          <h1 className="font-display text-2xl font-bold text-[#17231C]">
            {authTab === 'login' ? 'Sign In to ServiceLane' : 'Create Your Customer Account'}
          </h1>
          <p className="text-xs text-[#526258]">
            Local demonstration sign-in — saves your profile, bookings, and quotes in your browser.
          </p>
        </div>

        {/* Login / Sign Up Switch */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#F7F8F4] border border-[#E5EAE3]">
          <button
            type="button"
            onClick={() => {
              setAuthTab('login');
              setError('');
            }}
            className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
              authTab === 'login' ? 'bg-white text-[#153F2D] shadow-xs' : 'text-[#526258]'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('signup');
              setError('');
            }}
            className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
              authTab === 'signup' ? 'bg-white text-[#153F2D] shadow-xs' : 'text-[#526258]'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* OTP vs Password Switch */}
        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setAuthMethod('otp')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              authMethod === 'otp' ? 'bg-[#EAF2E9] text-[#153F2D]' : 'text-[#526258] hover:bg-[#F7F8F4]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Demo OTP</span>
          </button>
          <button
            type="button"
            onClick={() => setAuthMethod('password')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-colors ${
              authMethod === 'password' ? 'bg-[#EAF2E9] text-[#153F2D]' : 'text-[#526258] hover:bg-[#F7F8F4]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Password</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {authTab === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                Full Name *
              </label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-mobile" className="block text-xs font-semibold text-[#17231C] mb-1.5">
              Mobile Number *
            </label>
            <div className="flex gap-2">
              <input
                id="auth-mobile"
                type="tel"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="10-digit mobile number"
                className="flex-1 rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
              />
              {authMethod === 'otp' && (
                <button
                  type="button"
                  onClick={handleSendDemoOtp}
                  className="px-3.5 py-2.5 rounded-xl bg-[#EAF2E9] text-[#153F2D] text-xs font-semibold hover:bg-[#153F2D] hover:text-white transition-colors whitespace-nowrap"
                >
                  {otpSent ? 'Resend OTP' : 'Send Demo OTP'}
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#17231C] mb-1.5">
              Email Address *
            </label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
            />
          </div>

          {authMethod === 'otp' ? (
            <div>
              <label htmlFor="auth-otp" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                Demo OTP Code *
              </label>
              <input
                id="auth-otp"
                type="text"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="Click 'Send Demo OTP' (pre-fills 123456)"
                className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] font-mono tabular-nums"
              />
              {otpSent && (
                <p className="text-xs text-[#245B40] mt-1">
                  Demo OTP generated locally: <strong>123456</strong>
                </p>
              )}
            </div>
          ) : (
            <div>
              <label htmlFor="auth-pass" className="block text-xs font-semibold text-[#17231C] mb-1.5">
                Password *
              </label>
              <input
                id="auth-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#153F2D] text-white font-semibold text-sm hover:bg-[#245B40] transition-colors"
          >
            <span>{authTab === 'login' ? 'Sign In to Dashboard' : 'Create Demo Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-3 border-t border-[#E5EAE3] text-center">
          <Link to="/account" className="text-xs font-semibold text-[#153F2D] hover:underline">
            Continue directly to Demo Customer Dashboard →
          </Link>
        </div>
      </div>
    </div>
  );
};
