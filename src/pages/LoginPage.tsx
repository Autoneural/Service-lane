import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, PackageSearch } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_LOGO_URL } from '../data/media';
import { isValidEmail, isValidIndianMobile } from '../utils/marketplace';

interface LoginPageProps {
  mode?: 'login' | 'signup';
}

export const LoginPage: React.FC<LoginPageProps> = ({ mode = 'login' }) => {
  const { loginCustomer } = useApp();
  const navigate = useNavigate();

  const [authTab, setAuthTab] = useState<'login' | 'signup'>(mode);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

    setError('');
    loginCustomer({
      name: name.trim(),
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
            {authTab === 'login' ? 'Sign In to ServiceLane' : 'Create Your Customer Profile'}
          </h1>
          <p className="text-xs text-[#526258]">
            Save your contact details and addresses for faster service booking on this device.
          </p>
        </div>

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
            Sign In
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
            New Profile
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="auth-name" className="block text-xs font-semibold text-[#17231C] mb-1.5">
              Full Name *
            </label>
            <input
              id="auth-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
            />
          </div>

          <div>
            <label htmlFor="auth-mobile" className="block text-xs font-semibold text-[#17231C] mb-1.5">
              Mobile Number *
            </label>
            <input
              id="auth-mobile"
              type="tel"
              autoComplete="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit mobile number"
              className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C] tabular-nums"
            />
          </div>

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-[#17231C] mb-1.5">
              Email Address *
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-[#E5EAE3] px-3.5 py-2.5 text-sm text-[#17231C]"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#153F2D] text-white font-semibold text-sm hover:bg-[#245B40] transition-colors"
          >
            <span>{authTab === 'login' ? 'Continue to Dashboard' : 'Save & Continue'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-3 border-t border-[#E5EAE3] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <Link to="/track" className="inline-flex items-center gap-1.5 font-semibold text-[#153F2D] hover:underline">
            <PackageSearch className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Track an existing booking</span>
          </Link>
          <Link to="/account" className="font-medium text-[#526258] hover:text-[#153F2D] hover:underline">
            Open dashboard →
          </Link>
        </div>
      </div>
    </div>
  );
};
